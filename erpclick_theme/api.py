"""Resolve the launcher to real, permitted ERPNext resources.

The API returns navigation metadata only, never business documents. Availability
is computed from the current session's native Workspace/Page permissions and
DocType read permission. Navigation reads do not modify records. The separate
POST language endpoint changes only the current user’s display preference.
"""
import frappe
from erpclick_theme.module_catalog import build_workspace_catalog
from erpclick_theme.module_panels import build_module_panels

# Priority order for each tile. Optional apps simply resolve to None when absent.
# The keys and labels are shared with the UI catalog.
CANDIDATES = {
    "dashboard": (
        ("workspace", "Dashboard"), ("workspace", "Dashboards"), ("workspace", "Home"),
        ("doctype", "Dashboard"),
    ),
    "accounting": (
        ("workspace", "Accounting"), ("workspace", "Accounts"), ("doctype", "Sales Invoice"),
    ),
    "sales": (
        ("workspace", "Selling"), ("workspace", "Sales"), ("doctype", "Sales Order"),
        ("doctype", "Sales Invoice"),
    ),
    "pos": (
        ("page", "point-of-sale"), ("page", "pos"), ("workspace", "Point of Sale"),
        ("workspace", "POS"),
    ),
    "buying": (
        ("workspace", "Buying"), ("workspace", "Purchasing"), ("doctype", "Purchase Order"),
        ("doctype", "Purchase Invoice"),
    ),
    "stock": (
        ("workspace", "Stock"), ("workspace", "Inventory"), ("doctype", "Item"),
        ("doctype", "Warehouse"),
    ),
    "hr": (
        ("workspace", "HR"), ("workspace", "Human Resources"), ("doctype", "Employee"),
    ),
    "payroll": (
        ("workspace", "Payroll"), ("doctype", "Salary Slip"), ("doctype", "Payroll Entry"),
    ),
    "crm": (
        ("workspace", "CRM"), ("workspace", "Customer Relationship Management"),
        ("workspace", "Frappe CRM"), ("doctype", "Lead"), ("doctype", "Opportunity"),
    ),
    "manufacturing": (
        ("workspace", "Manufacturing"), ("doctype", "Work Order"), ("doctype", "BOM"),
    ),
    "projects": (
        ("workspace", "Projects"), ("workspace", "Project"), ("doctype", "Project"),
        ("doctype", "Task"),
    ),
    "maintenance": (
        ("workspace", "Maintenance"), ("doctype", "Maintenance Schedule"),
    ),
    "healthcare": (
        ("workspace", "Healthcare Reception"), ("workspace", "Healthcare"),
        ("workspace", "Health"), ("page", "healthcare-reception"),
        ("page", "reception"), ("doctype", "Patient Appointment"), ("doctype", "Patient"),
    ),
    "messaging": (
        ("workspace", "WA Pilot"), ("workspace", "WhatsApp"), ("workspace", "WhatsApp Integration"),
        ("workspace", "UltraMsg"), ("page", "wa-pilot"),
    ),
    "zatca": (
        ("workspace", "Zatca ERPClick"), ("workspace", "ZK ERP Click"),
        ("workspace", "Zakat ERP Click"), ("workspace", "ZATCA"), ("workspace", "ZATCA ERPGulf"),
        ("page", "zatca-dashboard"), ("doctype", "ZK ERP Click Setting"),
        ("doctype", "Zatca ERPClick Setting"), ("doctype", "Zatca ERPgulf Setting"),
    ),
    "ai": (
        ("workspace", "Artificial Intelligence"), ("workspace", "AI"),
        ("workspace", "AI Assistant"), ("workspace", "Frappe AI"),
        ("page", "ai-assistant"), ("page", "frappe-ai"),
    ),
    "users": (
        ("workspace", "Users"), ("workspace", "User Management"), ("doctype", "User"),
    ),
    "build": (
        ("workspace", "Build"), ("workspace", "Customization"), ("doctype", "DocType"),
        ("doctype", "Custom Field"), ("doctype", "Print Format"),
    ),
    "settings": (
        ("workspace", "Settings"), ("workspace", "System Settings"), ("doctype", "System Settings"),
    ),
}


def can_open_launcher():
    user = frappe.session.user
    return bool(user and user != "Guest" and (
        user == "Administrator" or frappe.get_cached_value("User", user, "user_type") == "System User"
    ))


def _native_workspace_rows():
    # Frappe revised the native Workspace API during the v16 series.
    from frappe.desk import desktop

    getter = getattr(desktop, "get_workspaces", None) or getattr(desktop, "get_workspace_sidebar_items", None)
    if not getter:
        return []
    try:
        result = getter() or {}
    except frappe.PermissionError:
        return []

    result = result.get("pages", []) if isinstance(result, dict) else result
    permitted = []
    for row in result or []:
        row = row if isinstance(row, dict) else row.as_dict()
        if not row.get("name") or row.get("is_hidden") or not row.get("public") or row.get("for_user"):
            continue
        # Exclude external/link-only Workspaces; tile routes must stay in Desk.
        if row.get("external_link") or row.get("type") in ("Link", "External"):
            continue
        permitted.append(row)
    return permitted


def _workspace_index(rows):
    permitted = {}
    for row in rows:
        name = row["name"]
        permitted.setdefault(str(name).casefold(), name)
        if row.get("title"):
            permitted.setdefault(str(row["title"]).casefold(), name)
    return permitted


def _native_pages():
    # Both native APIs honor Page role restrictions, including custom roles.
    try:
        from frappe.desk.desk_views import DeskViews
        getter = DeskViews.get_allowed_pages
    except ImportError:
        from frappe.boot import get_allowed_pages
        getter = get_allowed_pages
    try:
        pages = getter(cache=True)
    except frappe.PermissionError:
        return {}
    if isinstance(pages, dict):
        return {str(k).casefold(): str(k) for k in pages}
    return {str(p).casefold(): str(p) for p in (pages or []) if isinstance(p, str)}


def _doctype_route(name):
    if not frappe.db.exists("DocType", name):
        return None
    meta = frappe.get_meta(name)
    if meta.istable or not frappe.has_permission(name, ptype="read", throw=False):
        return None
    if meta.issingle:
        return ["Form", name, name]
    return ["List", name, "List"]


def _resolve(kind, name, workspaces, pages):
    if not isinstance(name, str) or not name or len(name) > 140:
        return None
    if kind == "workspace":
        actual = workspaces.get(name.casefold())
        return ["Workspaces", actual] if actual else None
    if kind == "page":
        actual = pages.get(name.casefold())
        return [actual] if actual else None
    if kind == "doctype":
        return _doctype_route(name)
    return None


def _workspace_targets(route, workspace_rows, workspaces, pages):
    """Read native navigation metadata for uncommon/custom Workspaces only.

    Parent was returned by Frappe's permitted Workspace API. Also check
    Workspace roles again and resolve every linked target with native
    permissions. Nothing from a private/hidden Workspace or a disabled link
    becomes a shortcut. Do not enumerate records or write configuration.
    """
    from frappe.desk import desktop

    workspace_class = getattr(desktop, "Workspace", None)
    row = workspace_rows.get(route[1]) if len(route) == 2 else None
    if not workspace_class or row is None:
        return []
    try:
        native = workspace_class(row, minimal=True)
        if not native.is_permitted():
            return []
        shortcuts = native.get_shortcuts() or []
        groups = native.doc.get_link_groups() or []
    except (frappe.PermissionError, AttributeError, TypeError):
        # v16 builds without these helpers still keep the native Overview.
        return []

    native_method = getattr(native, "is_item_allowed", None)
    native_function = getattr(desktop, "is_item_allowed", None)

    def allowed(item, kind):
        if callable(native_method):
            return native_method(item, kind)
        if callable(native_function):
            return native_function(item, kind, native)
        return False

    def entries():
        for item in shortcuts:
            # Specialized New/Tree/Kanban shortcuts must not silently turn
            # into a List route; they remain accessible in the native page.
            if item.get("doc_view") not in (None, "", "List"):
                continue
            yield item, item.get("type")
        for group in groups:
            if group.get("hidden"):
                continue
            for item in group.get("links", []):
                if not item.get("hidden") and not item.get("dependencies"):
                    yield item, item.get("link_type")

    result, seen = [], set()
    for item, kind in entries():
        name = item.get("link_to")
        if not isinstance(name, str) or not name or kind not in ("DocType", "Page", "Report"):
            continue
        try:
            permitted = allowed(name, kind)
        except (frappe.PermissionError, AttributeError, TypeError):
            permitted = False
        if not permitted:
            continue
        if kind == "Report":
            report = native.allowed_reports.get(name, {})
            if report.get("report_type") not in ("Query Report", "Script Report", "Custom Report"):
                continue
            ref = report.get("ref_doctype")
            target = ["query-report", name] if ref and _doctype_route(ref) else None
            icon = "ChartNoAxesCombined"
        else:
            target = _resolve(kind.lower(), name, workspaces, pages)
            icon = "FileText" if kind == "DocType" else "LayoutDashboard"
        if not target or tuple(target) in seen:
            continue
        seen.add(tuple(target))
        # Native title and explicitly Arabic translation; do not infer new
        # screen names or roles from the Workspace title.
        label = str(name)
        translate = getattr(frappe, "_", None)
        ar = translate(label, lang="ar") if callable(translate) else str(item.get("label") or label)
        result.append({"route": target, "ar": ar, "en": label, "icon": icon})
    return result


@frappe.whitelist()
def get_launcher_data():
    """Return only routes allowed to the calling Desk user."""
    if not can_open_launcher():
        frappe.throw("Desk access is required.", frappe.PermissionError)

    workspace_rows = _native_workspace_rows()
    workspaces, pages = _workspace_index(workspace_rows), _native_pages()
    configured = frappe.conf.get("erpclick_theme_routes") or {}
    configured = configured if isinstance(configured, dict) else {}
    routes = {}
    installed = set(frappe.get_installed_apps())

    for key, choices in CANDIDATES.items():
        if key in ("hr", "payroll") and "hrms" not in installed:
            choices = tuple((kind, name) for kind, name in choices if kind != "doctype")
        custom = configured.get(key)
        if isinstance(custom, dict):
            choices = ((custom.get("type"), custom.get("name")),) + choices
        for kind, name in choices:
            route = _resolve(kind, name, workspaces, pages)
            if route:
                routes[key] = route
                break

    # Two fallback tiles must not lead to the very same native route.
    used = set()
    unique_routes = {}
    for key, route in routes.items():
        identity = tuple(route)
        if identity not in used:
            unique_routes[key] = route
            used.add(identity)
    routes = unique_routes
    extras, grouped = build_workspace_catalog(
        workspace_rows, routes, CANDIDATES, getattr(frappe, "_", None)
    )
    user = frappe.session.user
    workspace_by_name = {row["name"]: row for row in workspace_rows}
    def optional_workspace_targets(route):
        try:
            return _workspace_targets(route, workspace_by_name, workspaces, pages)
        except Exception:
            # This is optional decoration for a previously verified native
            # workspace. An incompatible or stale custom shortcut must never
            # prevent the original Workspace or the launcher from opening.
            return []
    # A launcher is navigation, not an app marketplace. Never emit
    # placeholders for missing/unauthorized modules, even for administrators.

    native = ["desktop"] if "desktop" in pages else (
        ["Workspaces", workspaces["home"]] if "home" in workspaces else
        next((["Workspaces", page] for page in workspaces.values()), None)
    )
    return {
        "routes": routes,
        "extra_modules": extras,
        "module_children": grouped,
        "module_panels": build_module_panels(
            routes, extras, grouped, _doctype_route, set(configured),
            workspace_targets=optional_workspace_targets,
        ),
        "show_unavailable": False,
        "user": user,
        "full_name": frappe.get_cached_value("User", user, "full_name") or user,
        "native_route": native,
        "notifications_route": _doctype_route("Notification Log"),
    }


@frappe.whitelist(methods=["POST"])
def set_language(language):
    """Change only the calling System User's native language preference."""
    if not can_open_launcher():
        frappe.throw("Desk access is required.", frappe.PermissionError)
    if language not in ("ar", "en"):
        frappe.throw("Unsupported ERPClick language.")
    user = frappe.session.user
    # Deliberately scoped to one self-owned display preference; no user
    # identifier parameter and no changes to roles, passwords or documents.
    frappe.db.set_value("User", user, "language", language, update_modified=False)
    frappe.clear_cache(user=user)
    return {"language": language}
