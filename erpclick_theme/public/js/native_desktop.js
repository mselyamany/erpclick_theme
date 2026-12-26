/* Official Frappe page_js hook, independent of the global Desk asset hook. */
(function () {
    "use strict";
    const page = frappe.pages["desktop"];
    if (!page || page.__erpclickDesktopV1122) return;
    page.__erpclickDesktopV1122 = true;
    let loading = false;

    function mountNative() {
        if (frappe.boot?.erpclick_theme?.replace_desktop === false) return;
        if (window.ERPClickDesk) {
            window.ERPClickDesk.ensureDesktop();
            return;
        }
        if (loading) return;
        loading = true;
        frappe.require([
            "/assets/erpclick_theme/css/launcher.v1.12.4.css",
            "/assets/erpclick_theme/js/erpclick_desk.v1.12.4.js",
        ], function () {
            loading = false;
            window.ERPClickDesk?.ensureDesktop();
        });
    }

    for (const event of ["on_page_load", "on_page_show"]) {
        const original = page[event];
        page[event] = function (...args) {
            const result = typeof original === "function" ? original.apply(this, args) : undefined;
            mountNative();
            return result;
        };
    }
})();
