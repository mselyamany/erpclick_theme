"""Brand native login and Desk templates through Frappe's context hook."""
import frappe

from erpclick_theme.branding import TITLE, LOGO, enabled

LOGIN_SCRIPT = "/assets/erpclick_theme/js/erpclick_login.v1.12.1.js"
LOGIN_STYLE = "/assets/erpclick_theme/css/erpclick_login.v1.12.1.css"
SPLASH_STYLE = "/assets/erpclick_theme/css/erpclick_splash.v1.5.0.css"
ONBOARDING_STYLE = "/assets/erpclick_theme/css/erpclick_onboarding.v1.6.0.css"


def update_website_context(context):
    if not enabled():
        return
    path = str(context.get("path") or context.get("route") or "").strip("/")
    template = str(context.get("template") or "")
    if path == "login" or template == "www/login.html":
        # Runs AFTER Frappe www/login.py's get_context. No template copy,
        # database branding change or authentication replacement is needed.
        context.update(
            logo=LOGO, app_name=TITLE, favicon=LOGO, title="ERPClick | Login",
            splash_image=LOGO, show_language_picker=False,
        )
        # These read-only flags reflect native System Settings. They do not
        # enable a login method or alter the guest/user authentication policy.
        optional = {
            "erpclick-phone-login": "allow_login_using_mobile_number",
            "erpclick-username-login": "allow_login_using_user_name",
        }
        body = str(context.get("body_class") or "").split()
        body = [cls for cls in body if cls not in optional and cls != "erpclick-login"]
        body.append("erpclick-login")
        password_disabled = str(context.get("disable_user_pass_login") or "").lower() in {
            "1", "true", "yes", "on",
        }
        for cls, setting in optional.items():
            if not password_disabled and str(frappe.get_system_settings(setting) or "").lower() in {"1", "true", "yes", "on"}:
                body.append(cls)
        context["body_class"] = " ".join(body)
        for key, asset in (("web_include_js", LOGIN_SCRIPT), ("web_include_css", LOGIN_STYLE)):
            # Remove only this app's obsolete asset to avoid injecting two
            # login presentations when the template context is reused.
            old_asset = asset.replace("v1.12.1", "v1.8.0")
            items = [item for item in (context.get(key) or []) if item != old_asset]
            if asset not in items:
                items.append(asset)
            context[key] = items
    elif path == "desk" or path.startswith("desk/") or path == "app" or path.startswith("app/") or template == "www/desk.html":
        # Frappe v16 desk.html includes splash_screen.html before any JS.
        # This context variable is the native first-paint image source.
        context.update(app_name=TITLE, favicon=LOGO, splash_image=LOGO, logo=LOGO)
        styles = list(context.get("app_include_css") or [])
        for asset in (SPLASH_STYLE, ONBOARDING_STYLE):
            if asset not in styles:
                styles.append(asset)
        context["app_include_css"] = styles
