"""Set the default presentation route after a successful system-user session.

No password, token, cookie, authentication method or permission is changed.
An explicit redirect-to link remains subject to Frappe's own validation.
"""
import frappe
from erpclick_theme.branding import enabled


def set_modules_home(login_manager=None):
    if not enabled():
        return
    user = getattr(login_manager, "user", None) or frappe.session.user
    if user and user != "Guest" and (
        user == "Administrator" or frappe.get_cached_value("User", user, "user_type") == "System User"
    ):
        # Frappe website.utils.get_home_page reads this request-local flag.
        # No default_app or default_workspace document is written.
        frappe.local.flags.home_page = "/desk/desktop"
