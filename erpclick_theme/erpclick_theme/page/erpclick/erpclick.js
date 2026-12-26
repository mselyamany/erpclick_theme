/* Compatibility for bookmarks from version 1.0.0.
 * The actual theme is mounted on native ERPNext/Frappe routes now.
 */
(function () {
    const redirect = () => {
        if (window.ERPClickDesk) window.ERPClickDesk.openHome();
        else frappe.set_route("desktop");
    };
    frappe.pages["erpclick"].on_page_show = redirect;
})();
