"""Read-only bench diagnostic; deliberately not whitelisted."""
from pathlib import Path

import frappe

from erpclick_theme import __version__
from erpclick_theme.branding import enabled


def check():
    """Run with bench --site YOUR_SITE execute erpclick_theme.diagnostics.check."""
    installed = frappe.get_installed_apps()
    hooks = frappe.get_hooks()
    root = Path(frappe.get_app_path("erpclick_theme"))
    paths = [
        "public/js/erpclick_desk.v1.12.4.js",
        "public/css/launcher.v1.12.4.css",
        "public/css/erpclick_splash.v1.5.0.css",
        "public/css/erpclick_onboarding.v1.6.0.css",
        "public/js/erpclick_login.v1.12.1.js",
        "public/css/erpclick_login.v1.12.1.css",
        "public/js/native_desktop.js",
        "public/images/erp-click.png",
        "public/fonts/IBMPlexSansArabic-Regular.ttf",
        "public/fonts/IBMPlexSansArabic-SemiBold.ttf",
        "public/fonts/IBMPlexSansArabic-Bold.ttf",
    ]
    return {
        "version": __version__,
        "installed_on_site": "erpclick_theme" in installed,
        "erpnext_installed": "erpnext" in installed,
        "enabled": enabled(),
        "desk_js_hook": any("erpclick_desk.v1.12.4.js" in str(x) for x in hooks.get("app_include_js", [])),
        "desktop_page_hook": hooks.get("page_js", {}).get("desktop"),
        "login_context_hook": "erpclick_theme.web.update_website_context" in hooks.get("update_website_context", []),
        "session_hook": "erpclick_theme.session.set_modules_home" in hooks.get("on_session_creation", []),
        "source_assets_exist": {name: (root / name).is_file() for name in paths},
    }
