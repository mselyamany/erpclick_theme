"""Isolated route security tests; no ERPNext server required.

These doubles model native permissions. They do not replace integration tests
against a real Frappe/ERPNext installation.
"""
import importlib
import sys
import types
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


class PermissionError(Exception):
    pass


def workspace(name, **values):
    return {"name": name, "title": name, "public": 1, **values}


frappe = types.ModuleType("frappe")
frappe.PermissionError = PermissionError
frappe.whitelist = lambda **kw: lambda function: function
frappe.session = types.SimpleNamespace(user="Administrator")
frappe.conf = {}
frappe.is_system_user = True
frappe.readable = set()
frappe.workspaces = []
frappe.pages = {}
frappe.roles = []
frappe.doctypes = {}
frappe.get_roles = lambda: frappe.roles
frappe.system_settings = {}
frappe.get_system_settings = lambda key: frappe.system_settings.get(key)
frappe.get_installed_apps = lambda: frappe.installed_apps
frappe.get_cached_value = lambda doctype, name, field: (
    ("System User" if frappe.is_system_user else "Website User")
    if field == "user_type" else name
)
frappe.throw = lambda message, error=ValueError: (_ for _ in ()).throw(error(message))
frappe.db = types.SimpleNamespace(exists=lambda dt, name: name in frappe.doctypes)
frappe.get_meta = lambda name: frappe.doctypes[name]
frappe.has_permission = lambda name, **kw: name in frappe.readable

desk = types.ModuleType("frappe.desk")
desk.__path__ = []
desktop = types.ModuleType("frappe.desk.desktop")
desktop.get_workspaces = lambda: {"pages": frappe.workspaces}
desktop.get_workspace_sidebar_items = lambda: {"pages": frappe.workspaces}
desk.desktop = desktop
views = types.ModuleType("frappe.desk.desk_views")
views.DeskViews = types.SimpleNamespace(get_allowed_pages=lambda **_: frappe.pages)
boot = types.ModuleType("frappe.boot")
boot.get_allowed_pages = lambda **kw: frappe.pages
frappe.desk = desk
sys.modules.update({"frappe": frappe, "frappe.desk": desk,
                    "frappe.desk.desktop": desktop, "frappe.desk.desk_views": views,
                    "frappe.boot": boot})
api = importlib.import_module("erpclick_theme.api")
boot_hook = importlib.import_module("erpclick_theme.boot")
branding = importlib.import_module("erpclick_theme.branding")
web = importlib.import_module("erpclick_theme.web")
session = importlib.import_module("erpclick_theme.session")


class RouteTests(unittest.TestCase):
    def setUp(self):
        frappe.session.user = "Administrator"
        frappe.installed_apps = ["frappe", "erpnext", "hrms", "healthcare", "zatca_erpclick"]
        self.language_writes = []
        self.cache_clears = []
        frappe.db.set_value = lambda *args, **kwargs: self.language_writes.append((args, kwargs))
        frappe.clear_cache = lambda **kwargs: self.cache_clears.append(kwargs)
        frappe.is_system_user = True
        frappe.conf = {}
        frappe.system_settings = {}
        frappe.roles = []
        frappe.local = types.SimpleNamespace(flags=types.SimpleNamespace())
        frappe.readable = {"System Settings", "Notification Log", "Employee", "Sales Invoice"}
        frappe.doctypes = {
            name: types.SimpleNamespace(istable=False, issingle=name == "System Settings")
            for name in frappe.readable
        }
        frappe.workspaces = [workspace(x) for x in [
            "Home", "Accounting", "Selling", "Buying", "Stock", "HR", "Payroll", "CRM",
            "Manufacturing", "Projects", "Maintenance", "Healthcare Reception",
            "WA Pilot", "Zatca ERPClick", "AI", "Users", "Build",
        ]]
        frappe.pages = {"desktop": {}, "point-of-sale": {}}

    def test_all_reference_tiles_route_when_installed(self):
        data = api.get_launcher_data()
        self.assertEqual(set(data["routes"]), set(api.CANDIDATES))
        self.assertEqual(len(data["routes"]), 19)
        self.assertEqual(data["routes"]["pos"], ["point-of-sale"])
        self.assertEqual(data["routes"]["zatca"], ["Workspaces", "Zatca ERPClick"])
        self.assertEqual(data["routes"]["settings"], ["Form", "System Settings", "System Settings"])
        self.assertEqual(data["native_route"], ["desktop"])
        self.assertFalse(data["show_unavailable"])

    def test_hidden_private_and_external_not_linked(self):
        frappe.session.user = "staff@example.test"
        frappe.workspaces = [
            workspace("Accounting", is_hidden=1),
            workspace("HR", public=0, for_user="staff@example.test"),
            workspace("Stock", external_link="https://example.com"),
        ]
        frappe.pages = {}
        frappe.readable = set()
        result = api.get_launcher_data()
        self.assertFalse(result["show_unavailable"])
        self.assertEqual(result["routes"], {})
        self.assertIsNone(result["notifications_route"])

    def test_only_permitted_overrides_and_doctypes(self):
        frappe.session.user = "staff@example.test"
        frappe.workspaces = [workspace("Selling"), workspace("My Sales")]
        frappe.pages = {}
        frappe.conf = {"erpclick_theme_routes": {
            "sales": {"type": "workspace", "name": "My Sales"},
            "pos": {"type": "page", "name": "restricted-page"},
            "ai": {"type": "url", "name": "javascript:alert(1)"},
        }}
        frappe.readable = {"Employee"}
        result = api.get_launcher_data()
        self.assertEqual(result["routes"]["sales"], ["Workspaces", "My Sales"])
        self.assertEqual(result["routes"]["hr"], ["List", "Employee", "List"])
        self.assertNotIn("settings", result["routes"])
        self.assertNotIn("pos", result["routes"])
        self.assertNotIn("ai", result["routes"])

    def test_missing_apps_are_not_fabricated(self):
        frappe.workspaces = [workspace("Home"), workspace("Accounting")]
        frappe.pages = {}
        result = api.get_launcher_data()
        self.assertFalse(result["show_unavailable"])
        for key in ("zatca", "healthcare", "ai", "payroll", "messaging"):
            self.assertNotIn(key, result["routes"])

    def test_no_placeholder_or_generic_optional_module(self):
        frappe.installed_apps = ["frappe", "erpnext"]
        frappe.workspaces = [workspace("Home"), workspace("Assets")]
        frappe.pages = {}
        frappe.readable = {"Employee", "Communication", "POS Invoice", "Asset Maintenance"}
        frappe.doctypes = {name: types.SimpleNamespace(istable=False, issingle=False) for name in frappe.readable}
        result = api.get_launcher_data()
        self.assertFalse(result["show_unavailable"])
        for key in ("hr", "pos", "messaging", "maintenance", "healthcare", "zatca", "ai"):
            self.assertNotIn(key, result["routes"])
        self.assertIn("Assets", [x["title"] for x in result["extra_modules"]])

    def test_module_centers_use_real_permitted_routes(self):
        frappe.session.user = "employee@example.test"
        frappe.workspaces = [workspace("Selling"), workspace("Sales Setup"), workspace("Hidden", is_hidden=1)]
        frappe.readable = {"Sales Invoice", "Customer"}
        frappe.doctypes = {
            name: types.SimpleNamespace(istable=False, issingle=False)
            for name in ("Sales Invoice", "Customer", "Sales Order", "Quotation")
        }
        result = api.get_launcher_data()
        panel = result["module_panels"]["sales"]
        self.assertEqual(panel["entry_route"], ["List", "Sales Invoice", "List"])
        links = [x["route"] for x in panel["links"]]
        self.assertIn(["Workspaces", "Selling"], links)
        self.assertIn(["Workspaces", "Sales Setup"], links)
        self.assertIn(["List", "Customer", "List"], links)
        self.assertNotIn(["List", "Sales Order", "List"], links)
        self.assertNotIn(["List", "Quotation", "List"], links)
        self.assertNotIn("healthcare", result["module_panels"])
        self.assertEqual(len(links), len({tuple(x) for x in links}))
        metrics = [x["route"][1] for x in panel["links"] if x["metric"]]
        self.assertEqual(metrics, ["Sales Invoice", "Customer"])

    def test_desk_splash_context_before_scripts(self):
        context = {"path":"desk/sales-invoice", "splash_image":"/old-erpnext.svg",
                   "app_include_css":["native.css"], "boot":{}}
        web.update_website_context(context)
        self.assertEqual(context["splash_image"], branding.LOGO)
        self.assertEqual(context["favicon"], branding.LOGO)
        self.assertEqual(context["app_include_css"], ["native.css",web.SPLASH_STYLE,web.ONBOARDING_STYLE])
        web.update_website_context(context)
        self.assertEqual(context["app_include_css"].count(web.SPLASH_STYLE), 1)
        self.assertEqual(context["app_include_css"].count(web.ONBOARDING_STYLE), 1)
        public = {"path":"products", "splash_image":"/custom.png"}
        web.update_website_context(public)
        self.assertEqual(public["splash_image"], "/custom.png")
        self.assertNotIn("app_include_css",public)
        frappe.conf["erpclick_theme_replace_desktop"] = 0
        disabled = {"path":"desk", "splash_image":"/old.png"}
        web.update_website_context(disabled)
        self.assertEqual(disabled["splash_image"], "/old.png")
        self.assertNotIn("app_include_css",disabled)

    def test_custom_workspace_uses_only_its_native_permitted_screens(self):
        frappe.session.user = "staff@example.test"
        frappe.workspaces = [workspace("My Custom Workspace"), workspace("Hidden", is_hidden=1)]
        frappe.pages = {"allowed-page": {}}
        frappe.readable = {"Custom Record", "Another Record", "Report Record", "Hidden Record", "New Record"}
        frappe.doctypes = {name: types.SimpleNamespace(istable=False, issingle=False)
            for name in frappe.readable | {"Restricted Record"}}
        class NativeWorkspace:
            def __init__(self, row, minimal=False):
                self.doc = types.SimpleNamespace(get_link_groups=lambda: [
                    {"links":[{"link_type":"DocType","link_to":"Another Record"},
                              {"link_type":"DocType","link_to":"Restricted Record"},
                              {"link_type":"DocType","link_to":"Hidden Record","hidden":1},
                              {"link_type":"Page","link_to":"allowed-page"},
                              {"link_type":"Page","link_to":"unknown-page"},
                              {"link_type":"Report","link_to":"Actual Report"}]},
                    {"hidden":1,"links":[{"link_type":"DocType","link_to":"Hidden Record"}]}
                ])
                self.allowed_reports = {"Actual Report":{"report_type":"Query Report","ref_doctype":"Report Record"}}
            def is_permitted(self): return True
            def get_shortcuts(self):
                return [{"type":"DocType","link_to":"Custom Record","doc_view":"List"},
                        {"type":"DocType","link_to":"New Record","doc_view":"New"},
                        {"type":"DocType","link_to":"Restricted Record"}]
            def is_item_allowed(self, name, kind): return name != "Restricted Record"
        desktop.Workspace = NativeWorkspace
        try:
            result = api.get_launcher_data()
        finally:
            del desktop.Workspace
        panel = result["module_panels"]["workspace:My Custom Workspace"]
        links = [x["route"] for x in panel["links"]]
        self.assertIn(["Workspaces","My Custom Workspace"],links)
        self.assertIn(["List","Custom Record","List"],links)
        self.assertIn(["List","Another Record","List"],links)
        self.assertIn(["allowed-page"],links)
        self.assertIn(["query-report","Actual Report"],links)
        self.assertNotIn(["List","Restricted Record","List"],links)
        self.assertNotIn(["List","Hidden Record","List"],links)
        self.assertNotIn(["List","New Record","List"],links)
        self.assertNotIn(["unknown-page"],links)
        self.assertNotIn("workspace:Hidden",result["module_panels"])

    def test_pos_center_preserves_actual_cashier_page(self):
        frappe.readable.add("POS Invoice")
        frappe.doctypes["POS Invoice"] = types.SimpleNamespace(istable=False, issingle=False)
        data = api.get_launcher_data()
        self.assertEqual(data["routes"]["pos"],["point-of-sale"])
        panel = data["module_panels"]["pos"]
        self.assertEqual(panel["entry_route"],["List","POS Invoice","List"])
        self.assertIn(["point-of-sale"],[link["route"] for link in panel["links"]])

    def test_guest_and_website_user_rejected(self):
        for user, system_user in [("Guest", False), ("website@example.test", False)]:
            frappe.session.user = user
            frappe.is_system_user = system_user
            with self.assertRaises(PermissionError):
                api.get_launcher_data()

    def test_old_v16_workspace_and_page_api(self):
        original = desktop.get_workspaces
        del desktop.get_workspaces
        original_views = sys.modules.pop("frappe.desk.desk_views")
        try:
            self.assertEqual(api.get_launcher_data()["routes"]["pos"], ["point-of-sale"])
        finally:
            desktop.get_workspaces = original
            sys.modules["frappe.desk.desk_views"] = original_views

    def test_child_tables_never_open(self):
        frappe.doctypes["Employee"].istable = True
        frappe.workspaces = []
        self.assertNotIn("hr", api.get_launcher_data()["routes"])

    def test_single_native_entry_preserves_other_apps_and_dock(self):
        native = {"app_name": "erpnext", "app_title": "ERPNext", "app_logo_url": "/old.svg",
                  "app_route": "/desk/home", "dock": [{"module": "Accounting"}], "on_apps_screen": True}
        extra = {"app_name": "erpclick_theme", "app_title": "ERPClick", "on_apps_screen": True}
        zatca = {"app_name": "zatca_erpclick", "app_title": "Zatca ERPClick", "on_apps_screen": True}
        result = {"app_data": [native, extra, zatca], "desktop_icons": [
            {"app": "erpnext", "icon_type": "App", "label": "ERPNext", "name": "ERPNext", "link": "/desk/home"},
            {"app": "erpclick_theme", "icon_type": "App", "label": "ERPClick", "name": "ERPClick", "link": "/app/erpclick"},
            {"icon_type": "Link", "label": "Accounting", "parent_icon": "ERPNext"},
            {"icon_type": "App", "app": "zatca_erpclick", "label": "Zatca ERPClick"},
        ]}
        boot_hook.extend_bootinfo(result)
        self.assertEqual([row["app_name"] for row in result["app_data"]], ["erpnext", "zatca_erpclick"])
        row = result["app_data"][0]
        self.assertEqual(row["app_title"], "ERPClick")
        self.assertEqual(row["app_logo_url"], branding.LOGO)
        self.assertEqual(row["app_route"], "/desk/home")
        self.assertEqual(row["dock"], native["dock"])
        self.assertEqual(native["app_title"], "ERPNext")
        self.assertEqual(result["app_data"][1], zatca)
        self.assertEqual(len(result["desktop_icons"]), 3)
        self.assertEqual(result["desktop_icons"][0]["label"], "ERPClick")
        self.assertEqual(result["desktop_icons"][0]["name"], "ERPNext")
        self.assertEqual(result["desktop_icons"][1]["parent_icon"], "ERPClick")

    def test_public_list_only_styles_native_permissions(self):
        rows = [{"name": "erpnext", "title": "ERPNext", "route": "/desk/home"},
                {"name": "erpclick_theme", "title": "ERPClick", "route": "/app/erpclick"},
                {"name": "other", "title": "Other", "route": "/other"}]
        result = branding.brand_apps(rows)
        self.assertEqual([r["name"] for r in result], ["erpnext", "other"])
        self.assertEqual(result[0]["title"], "ERPClick")
        self.assertEqual(result[0]["route"], "/desk/home")
        self.assertEqual(branding.brand_apps([rows[2]]), [rows[2]])
        self.assertEqual(branding.brand_apps(rows, active=False)[0]["title"], "ERPNext")

    def test_no_second_app_registration(self):
        hooks = importlib.import_module("erpclick_theme.hooks")
        self.assertFalse(hasattr(hooks, "add_to_apps_screen"))
        self.assertFalse(hasattr(hooks, "app_home"))
        self.assertEqual(hooks.app_name, "erpclick_theme")

    def test_additional_permitted_modules(self):
        frappe.workspaces += [workspace("Quality"), workspace("Support"),
                              workspace("Child", parent_page="Quality"),
                              workspace("Hidden", is_hidden=1), workspace("Private", public=0)]
        result = api.get_launcher_data()
        names = [m["title"] for m in result["extra_modules"]]
        self.assertIn("Quality", names)
        self.assertIn("Support", names)
        self.assertNotIn("Hidden", names)
        self.assertNotIn("Private", names)
        self.assertNotIn("Child", names)
        self.assertNotIn("Accounting", names)
        self.assertEqual(result["module_children"]["workspace:Quality"][0]["route"], ["Workspaces", "Child"])

    def test_flattened_v16_submodules_grouped_once(self):
        names = ["Flow", "HR Setup", "Tenure", "Recruitment", "Shift & Attendance", "Leaves",
                 "Invoicing", "Payments", "Financial Reports", "Expenses", "Performance",
                 "Tax & Benefits", "Quality", "Website", "Support", "ERPNext Settings",
                 "Integrations", "Automation", "Printing", "System", "Email"]
        frappe.workspaces += [workspace(name) for name in names] + [
            workspace("Private", public=0, module="HR"), workspace("Secret", is_hidden=1, module="Accounts"),
        ]
        result = api.get_launcher_data()
        children = result["module_children"]
        expected = {"hr": ["HR Setup", "Tenure", "Recruitment", "Shift & Attendance", "Leaves", "Performance"],
                    "accounting": ["Invoicing", "Payments", "Financial Reports", "Expenses"],
                    "payroll": ["Tax & Benefits"], "settings": ["ERPNext Settings", "Integrations", "System", "Email"],
                    "build": ["Flow", "Automation", "Printing"]}
        for key, labels in expected.items():
            self.assertEqual({x["route"][1] for x in children[key]}, set(labels))
        self.assertEqual({x["route"][1] for x in result["extra_modules"]}, {"Quality", "Website", "Support"})
        self.assertEqual(children["hr"][0]["title_ar"], "إعدادات الموارد البشرية")
        self.assertEqual(children["settings"][0]["title"], "ERPClick Settings")
        all_entries = result["extra_modules"] + [x for items in children.values() for x in items]
        identities = [tuple(x["route"]) for x in all_entries] + [tuple(x) for x in result["routes"].values()]
        self.assertEqual(len(identities), len(set(identities)))

    def test_child_permission_without_main_route(self):
        frappe.session.user = "staff@example.test"
        frappe.workspaces = [workspace("Recruitment"), workspace("Leaves", is_hidden=1)]
        frappe.readable = set()
        frappe.pages = {}
        result = api.get_launcher_data()
        self.assertNotIn("hr", result["routes"])
        self.assertEqual(result["extra_modules"], [])
        self.assertEqual([x["route"] for x in result["module_children"]["hr"]], [["Workspaces", "Recruitment"]])

    def test_language_changes_only_calling_user(self):
        frappe.session.user = "staff@example.test"
        self.assertEqual(api.set_language("ar"), {"language": "ar"})
        self.assertEqual(self.language_writes, [(("User", "staff@example.test", "language", "ar"), {"update_modified": False})])
        self.assertEqual(self.cache_clears, [{"user": "staff@example.test"}])
        with self.assertRaises(ValueError):
            api.set_language("invalid")
        frappe.session.user = "Guest"
        with self.assertRaises(PermissionError):
            api.set_language("en")
        self.assertEqual(len(self.language_writes), 1)

    def test_login_context_native_logo_and_title(self):
        ctx = {"path":"login", "logo":"/old.svg", "favicon":"/old.ico",
               "title":"Login", "web_include_js":["native.js"]}
        web.update_website_context(ctx)
        self.assertEqual(ctx["logo"], branding.LOGO)
        self.assertEqual(ctx["favicon"], branding.LOGO)
        self.assertEqual(ctx["title"], "ERPClick | Login")
        self.assertEqual(ctx["splash_image"], branding.LOGO)
        self.assertFalse(ctx["show_language_picker"])
        self.assertNotIn("erpclick-phone-login", ctx["body_class"])
        frappe.system_settings = {"allow_login_using_mobile_number": 1, "allow_login_using_user_name": "1"}
        web.update_website_context(ctx)
        self.assertIn("erpclick-phone-login", ctx["body_class"].split())
        self.assertIn("erpclick-username-login", ctx["body_class"].split())
        self.assertEqual(ctx["body_class"].split().count("erpclick-login"), 1)
        self.assertEqual(ctx["web_include_js"].count(web.LOGIN_SCRIPT), 1)
        ctx["disable_user_pass_login"] = 1
        web.update_website_context(ctx)
        self.assertNotIn("erpclick-phone-login", ctx["body_class"])
        ctx["disable_user_pass_login"] = 0
        frappe.system_settings = {}
        web.update_website_context(ctx)
        self.assertNotIn("erpclick-phone-login", ctx["body_class"])
        self.assertNotIn("erpclick-username-login", ctx["body_class"])
        self.assertIn(web.LOGIN_SCRIPT, ctx["web_include_js"])
        self.assertIn("native.js", ctx["web_include_js"])
        other = {"path":"products", "logo":"/custom.svg"}
        web.update_website_context(other)
        self.assertEqual(other["logo"], "/custom.svg")
        self.assertNotIn("web_include_js", other)
        frappe.conf["erpclick_theme_replace_desktop"] = 0
        disabled = {"path":"login", "logo":"/old.svg"}
        web.update_website_context(disabled)
        self.assertEqual(disabled["logo"], "/old.svg")

    def test_successful_system_session_home_only(self):
        session.set_modules_home(types.SimpleNamespace(user="Administrator"))
        self.assertEqual(frappe.local.flags.home_page, "/desk/desktop")
        frappe.local.flags = types.SimpleNamespace()
        frappe.is_system_user = False
        session.set_modules_home(types.SimpleNamespace(user="website@example.test"))
        self.assertFalse(hasattr(frappe.local.flags,"home_page"))

    def test_toggle_in_boot_info(self):
        result = {}
        boot_hook.extend_bootinfo(result)
        self.assertTrue(result["erpclick_theme"]["replace_desktop"])
        for value in [0, False, "false"]:
            frappe.conf["erpclick_theme_replace_desktop"] = value
            boot_hook.extend_bootinfo(result)
            self.assertFalse(result["erpclick_theme"]["replace_desktop"])


if __name__ == "__main__":
    unittest.main()
