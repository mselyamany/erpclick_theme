app_name = "erpclick_theme"
app_title = "ERPClick Theme"
app_publisher = "Click Business Solutions"
app_description = "ERPClick module landing screen and login identity for ERPNext"
app_email = ""
app_license = "MIT"
required_apps = ["erpnext"]

# Never publish a second app tile.
app_include_css = ["/assets/erpclick_theme/css/launcher.v1.12.4.css"]
app_include_js = ["/assets/erpclick_theme/js/erpclick_desk.v1.12.4.js"]
# Official native page hook additionally mounts the launcher even when
# browser/router startup timing differs across the v16 series.
page_js = {"desktop": "public/js/native_desktop.js"}
extend_bootinfo = ["erpclick_theme.boot.extend_bootinfo"]

# Path-scoped server template branding + default route for new System User sessions.
update_website_context = ["erpclick_theme.web.update_website_context"]
on_session_creation = ["erpclick_theme.session.set_modules_home"]

override_whitelisted_methods = {
    "frappe.apps.get_apps": "erpclick_theme.branding.get_apps",
}
