/* ERPClick native Desk interiors. Add an independent home link beside the
 * native breadcrumbs; never replace native buttons, forms or data. */
(function () {
    "use strict";
    if (window.ERPClickInterior) return;

    const HOME = "/desk/desktop";
    const LOGO = "/assets/erpclick_theme/images/erp-click.png";
    let activePage = null;
    let activeHead = null;
    let observer = null;
    let pending = false;
    let state = null;
    const viewClasses = ["ec-standard-view","ec-view-list","ec-view-form","ec-view-report",
        "ec-view-workspace","ec-view-page"];

    function viewClass(route, page) {
        const first = String(route[0] || "").toLowerCase();
        const subtype = String(route[2] || "").toLowerCase();
        if (first === "form") return "ec-view-form";
        if (first === "query-report" || first === "report" ||
            (first === "list" && ["report", "report builder"].includes(subtype))) return "ec-view-report";
        if (first === "tree" || (first === "list" && (!subtype || ["list","tree"].includes(subtype)))) return "ec-view-list";
        if (first === "workspaces" || isWorkspace(route, page)) return "ec-view-workspace";
        return "ec-view-page";
    }

    function clearPage(keepSidebar = false) {
        if (!keepSidebar) window.ERPClickRail?.clear();
        window.ERPClickInvoice?.clear();
        window.ERPClickPrintToolbar?.clear();
        observer?.disconnect();
        observer = null;
        if (activePage) {
            activePage.classList.remove("ec-interior-page", "ec-workspace-page", ...viewClasses);
            for (const node of activePage.querySelectorAll(".ec-home-crumb")) node.remove();
        }
        activePage = activeHead = null;
    }

    function pageElement() {
        const known = window.frappe?.container?.page;
        if (known?.querySelector && known.classList?.contains("page-container")) return known;
        if (typeof document.querySelectorAll !== "function") return null;
        const pages = Array.from(document.querySelectorAll(".page-container"));
        return pages.find(page => !page.closest(".modal") && page.getClientRects().length > 0) || null;
    }

    function makeCrumb(ar, goHome, module, navigate) {
        const wrap = document.createElement("span");
        wrap.className = "ec-home-crumb";
        const link = document.createElement("a");
        link.className = "ec-home-link";
        link.href = HOME;
        const label = ar ? "التطبيقات" : "Applications";
        link.setAttribute("aria-label", ar ? "العودة إلى تطبيقات ERPClick" : "Return to ERPClick applications");
        link.title = ar ? "العودة إلى شاشة التطبيقات" : "Back to applications";
        const logo = document.createElement("img");
        logo.src = LOGO;
        logo.alt = "";
        logo.width = 22;
        logo.height = 22;
        const text = document.createElement("span");
        text.className = "ec-home-label";
        text.textContent = label;
        link.append(logo, text);
        link.addEventListener("click", event => {
            // Keep the normal link action for new-tab and modifier clicks.
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            goHome();
        });
        const separator = document.createElement("span");
        separator.className = "ec-home-separator";
        separator.setAttribute("aria-hidden", "true");
        sepText(separator, ar);
        wrap.append(link, separator);
        if (module && typeof navigate === "function") {
            const segment = document.createElement("span");
            segment.className = "ec-module-crumb-wrap";
            const button = document.createElement("button");
            button.type = "button";
            button.className = "ec-module-crumb";
            button.textContent = ar ? (module.ar || module.en) : (module.en || module.ar);
            button.title = ar ? "فتح الوحدة" : "Open module";
            button.addEventListener("click", () => navigate(module.route, module.id));
            const nextSeparator = document.createElement("span");
            nextSeparator.className = "ec-home-separator";
            nextSeparator.setAttribute("aria-hidden", "true");
            sepText(nextSeparator, ar);
            segment.append(button, nextSeparator);
            wrap.append(segment);
        }
        return wrap;
    }

    function sepText(node, ar) { node.textContent = ar ? "‹" : "›"; }

    function isWorkspace(route, page) {
        const lead = String(route[0] || "").toLowerCase();
        return lead === "workspaces" || lead === "workspace" && route.length === 1 ||
            page.id === "page-Workspaces" || page.id === "page-workspaces";
    }

    function paint() {
        pending = false;
        if (!state?.enabled || state.launcherVisible) {
            clearPage();
            return;
        }
        const page = pageElement();
        if (!page) return;
        if (page !== activePage) {
            clearPage(true);
            activePage = page;
        }
        const route = state.route || [];
        page.classList.add("ec-interior-page");
        const view = viewClass(route, page);
        const standard = view !== "ec-view-page";
        page.classList.toggle("ec-workspace-page", view === "ec-view-workspace");
        page.classList.toggle("ec-standard-view", standard);
        for (const cls of viewClasses.slice(1)) page.classList.toggle(cls, cls === view);
        const knownCustomPage = view === "ec-view-page" && route.length === 1 &&
            !/^(point[-_ ]of[-_ ]sale|pos|posawesome|desktop)$/i.test(route[0]) &&
            Boolean(window.ERPClickModulePanel?.choose(state.data,route,state.preferred)) &&
            window.frappe?.app?.sidebar?.page_allows_sidebar?.() === true;
        window.ERPClickRail?.sync(page, state, standard || knownCustomPage);
        window.ERPClickInvoice?.sync(page, state, view);
        window.ERPClickPrintToolbar?.sync(page, state, view);
        // v16 page.html uses .title-area with .navbar-breadcrumbs; older
        // minor releases still expose .page-title/.page-head-content.
        const head = page.querySelector(".page-head");
        const target = head?.querySelector(".title-area") ||
            head?.querySelector(".page-title") ||
            head?.querySelector(".page-head-content") || head;
        if (!target) return;
        const ar = String(state.language || "").toLowerCase().startsWith("ar");
        // Module segment uses an actual permitted route. Keep the existing
        // native breadcrumbs/record title and avoid a repeated workspace name.
        let module;
        if (standard && view !== "ec-view-workspace" && state.data && window.ERPClickRail) {
            const modules = window.ERPClickRail.items(state.data, window.ERPClickLauncher?.catalog || []);
            const id = window.ERPClickRail.selected(modules, state.data, route, state.preferred);
            module = modules.find(m => m.id === id);
            const text = ar ? module?.ar || module?.en : module?.en || module?.ar;
            const nativeTrail = target.querySelector(".navbar-breadcrumbs");
            // Old v16 renders module / DocType in <ul><li>; newer v16
            // commonly renders a shorter <nav><ol><li> trail. Trust a
            // complete native trail. Never concatenate another module in
            // front of it (even if its translated label differs).
            const clean = value => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
            const nativeItems = Array.from(nativeTrail?.querySelectorAll("li") || [])
                .map(li => clean(li.textContent)).filter(Boolean);
            const aliases = [text, module?.ar, module?.en, module?.originalRoute?.[1]]
                .filter(Boolean).map(clean);
            const nativeText = clean(nativeTrail?.textContent);
            if (nativeItems.length > 1 || nativeItems.some(label => aliases.includes(label)) ||
                aliases.includes(nativeText) ||
                nativeText.split(/\s*[\/›‹]\s*/).some(label => aliases.includes(label))) module = undefined;
        }
        const expectedModule = (ar ? module?.ar || module?.en : module?.en || module?.ar) || "";
        const existing = target.querySelector(".ec-home-crumb");
        if (existing && (existing.querySelector(".ec-home-label")?.textContent !== (ar ? "التطبيقات" : "Applications") ||
            (existing.querySelector(".ec-module-crumb")?.textContent || "") !== expectedModule)) existing.remove();
        if (!target.querySelector(".ec-home-crumb")) target.prepend(makeCrumb(ar, state.goHome, module, state.navigate));
        if (activeHead !== head) {
            observer?.disconnect();
            activeHead = head;
            // Observe only the active page header, not document or forms.
            // Native rerenders may replace title-area; reinsert idempotently.
            if (typeof MutationObserver !== "undefined") {
                observer = new MutationObserver(schedule);
                observer.observe(head, {childList: true, subtree: true});
            }
        }
    }

    function schedule() {
        if (pending) return;
        pending = true;
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(paint);
        else setTimeout(paint, 0);
    }

    window.ERPClickInterior = {
        sync(options) {
            state = options;
            if (!options.enabled || options.launcherVisible) {
                clearPage();
                return;
            }
            schedule();
        },
        clear() { state = null; clearPage(); },
    };
})();
