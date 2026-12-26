"""Presentation-only branding of the existing ERPNext entry.

Keep the technical identity, route permissions, dock and workspaces of ERPNext.
Never publish a second application entry and never update ERPNext's database
records or source files.
"""
import frappe

APP = "erpnext"
THEME = "erpclick_theme"
TITLE = "ERPClick"
LOGO = "/assets/erpclick_theme/images/erp-click.png"


def enabled():
    value = frappe.conf.get("erpclick_theme_replace_desktop", 1)
    return str(value).lower() not in {"0", "false", "no", "off"}


def brand_apps(rows, active=True):
    """Adapt native frappe.apps.get_apps results without granting access."""
    result = []
    for row in rows or []:
        if row.get("name") == THEME:
            continue
        if active and row.get("name") == APP:
            row = {**row, "title": TITLE, "logo": LOGO}
        result.append(row)
    return result


def brand_app_data(rows, active=True):
    """Adapt Desk's app switcher; preserve the actual ERPNext app key."""
    result = []
    for row in rows or []:
        if row.get("app_name") == THEME:
            continue
        if active and row.get("app_name") == APP:
            row = {**row, "app_title": TITLE, "app_logo_url": LOGO}
        result.append(row)
    return result


def _theme_icon(row):
    return row.get("icon_type") == "App" and (
        row.get("app") == THEME or (
            not row.get("app") and row.get("label") == TITLE
            and str(row.get("link") or "").rstrip("/").endswith("/erpclick")
        )
    )


def _erp_icon(row):
    return row.get("icon_type") == "App" and (
        row.get("app") == APP or (not row.get("app") and row.get("label") == "ERPNext")
    )


def brand_desktop_icons(rows, active=True):
    """Filter stale v1 theme icons and brand the native ERPNext icon in memory.

    Old v16 uses Desktop Icon records; the newer Apps screen uses app_data.
    Keep document names and all other icon fields. Remap nested label references
    in the returned presentation only. Do not delete or rename stored records.
    """
    rows = rows or []
    suppressed = {r.get("label") for r in rows if _theme_icon(r)}
    native_labels = {r.get("label") for r in rows if _erp_icon(r)}
    result = []
    for original in rows:
        if _theme_icon(original):
            continue
        row = dict(original)
        if active and _erp_icon(row):
            row.update(label=TITLE, logo_url=LOGO, icon_image=LOGO)
        if active and row.get("parent_icon") in native_labels:
            row["parent_icon"] = TITLE
        elif row.get("parent_icon") in suppressed and row.get("parent_icon") not in native_labels:
            # Keep any user-created child shortcuts reachable instead of hiding them.
            row["parent_icon"] = None
        result.append(frappe._dict(row) if hasattr(frappe, "_dict") else row)
    return result


@frappe.whitelist()
def get_apps():
    """UI API override: native permission filtering happens first."""
    from frappe.apps import get_apps as native_get_apps

    return brand_apps(native_get_apps(), enabled())
