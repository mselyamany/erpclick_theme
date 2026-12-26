/* ERPClick top Print shortcut for native invoice forms.
 * The stock Frappe print command, permissions, Print Settings and print
 * formats remain authoritative. No copies, form edits or auto-printing. */
(function () {
    "use strict";
    if (window.ERPClickPrintToolbar) return;
    const INVOICES = new Set(["Sales Invoice", "Purchase Invoice", "POS Invoice"]);
    let current = null;
    const unwrap = value => value?.nodeType === 1 ? value : value?.[0] || null;

    function printableForm(page, route, view) {
        if (view !== "ec-view-form" || String(route?.[0] || "").toLowerCase() !== "form") return null;
        const frm = window.cur_frm || window.frappe?.cur_frm;
        if (!frm || !INVOICES.has(frm.doctype) || frm.doctype !== route[1] ||
            frm.in_dialog || !frm.doc || !frm.meta || !frm.doc.name || typeof frm.print_doc !== "function") return null;
        if (route[2] && String(route[2]) !== String(frm.docname || frm.doc.name)) return null;
        const layout = unwrap(frm.layout?.wrapper);
        if (!layout || !page?.contains?.(layout)) return null;
        try {
            // Frappe's sidebar/menu use this exact test. It incorporates
            // permissions, submitted/draft/cancelled Print Settings and Singles.
            // Unsaved invoices have no persistent document to print.
            if (frm.doc.__islocal || frm.is_new?.() ||
                typeof window.frappe?.model?.can_print_doc !== "function" ||
                !window.frappe.model.can_print_doc(frm)) return null;
        } catch (_) {
            return null;
        }
        return frm;
    }

    function visible(node) {
        return !node.closest(".hide,.hidden,[hidden]") &&
            (typeof node.getClientRects !== "function" || node.getClientRects().length > 0);
    }

    function existingTopPrint(toolbar, ar) {
        const nativeLabel = typeof window.__ === "function" ? window.__("Print") : "";
        const labels = new Set(["print", "طباعة", "اطبع", String(nativeLabel).trim().toLowerCase()].filter(Boolean));
        for (const b of toolbar.querySelectorAll("button")) {
            if (b.classList.contains("ec-print-toolbar-btn") || !visible(b)) continue;
            const names = ["aria-label","title","data-original-title","data-bs-original-title","data-label"]
                .map(k => b.getAttribute(k)).concat(b.textContent);
            if (names.some(x => labels.has(String(x || "").trim().toLowerCase()))) return true;
            for (const use of b.querySelectorAll("svg use")) {
                const href = use.getAttribute("href") || use.getAttribute("xlink:href") || "";
                if (/(?:^#|[-_])print(?:er)?$/i.test(href)) return true;
            }
        }
        return false;
    }

    function printerIcon() {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns,"svg");
        for (const [key,value] of Object.entries({
            viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.8",
            "stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",focusable:"false"
        })) svg.setAttribute(key,value);
        for (const [tag,attrs] of window.ERPClickIcons?.Printer || []) {
            const child = document.createElementNS(ns,tag);
            for (const [key,value] of Object.entries(attrs)) child.setAttribute(key,value);
            svg.appendChild(child);
        }
        return svg;
    }

    function clear() {
        current?.button?.remove();
        current = null;
    }

    function sync(page,state,view) {
        const route = state?.route;
        const frm = state?.enabled !== false && !state?.launcherVisible ? printableForm(page,route,view) : null;
        const head = page?.querySelector?.(".page-head");
        const toolbar = head?.querySelector(".standard-actions");
        const ar = String(state?.language || "").toLowerCase().startsWith("ar");
        if (!frm || !toolbar || existingTopPrint(toolbar,ar)) {clear();return;}
        const label = ar ? "طباعة" : "Print";
        if (current?.page === page && current.toolbar === toolbar &&
            current.frm === frm && current.ar === ar && toolbar.contains(current.button)) {
            current.route = route;
            return;
        }
        clear();
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ec-print-toolbar-btn";
        button.setAttribute("aria-label",label);
        button.setAttribute("title",label);
        const span = document.createElement("span");
        span.className = "ec-print-toolbar-label";
        span.textContent = label;
        button.append(printerIcon(),span);
        button.addEventListener("click",() => {
            if (current?.button !== button || !toolbar.contains(button)) return;
            const activePage = window.frappe?.container?.page;
            // If the native router has already moved on, do not print a stale
            // record, even during the interval before the next paint.
            if (activePage?.nodeType === 1 && activePage !== page) return;
            let latestRoute;
            try {latestRoute = window.frappe?.get_route?.() || current.route;}
            catch (_) {return;}
            const active = printableForm(page,latestRoute,"ec-view-form");
            if (active && active === current.frm) active.print_doc();
        });
        const primary = toolbar.querySelector(".primary-action-group") || toolbar.querySelector(".primary-action");
        if (primary?.parentElement === toolbar) toolbar.insertBefore(button,primary);
        else toolbar.append(button);
        current = {page,toolbar,button,frm,ar,route};
    }

    window.ERPClickPrintToolbar = {sync,clear};
})();
