/* Read-only local diagnostic for ERPClick Desk viewport issues.
 * Run in DevTools Console while the problem is visible. It reads geometry,
 * computed layout styles and theme asset names; no network or DB operations,
 * no document records, user names, URLs, form values or page text. */
(() => {
    const round = n => Math.round(n * 10) / 10;
    const geometry = el => {
        if (!el) return null;
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        return {
            tag: el.tagName.toLowerCase(),
            classes: Array.from(el.classList).filter(c => /^[a-zA-Z0-9_-]+$/.test(c)).slice(0, 15),
            rect: [r.left, r.top, r.width, r.height].map(round),
            client: [el.clientWidth, el.clientHeight],
            scroll: [el.scrollWidth, el.scrollHeight, round(el.scrollLeft), round(el.scrollTop)],
            layout: { position: s.position, display: s.display, direction: s.direction,
                width: s.width, height: s.height, minWidth: s.minWidth, minHeight: s.minHeight,
                maxWidth: s.maxWidth, maxHeight: s.maxHeight, overflowX: s.overflowX, overflowY: s.overflowY,
                left: s.left, right: s.right, top: s.top, bottom: s.bottom,
                marginLeft: s.marginLeft, marginRight: s.marginRight, transform: s.transform }
        };
    };
    const one = selector => geometry(document.querySelector(selector));
    const assets = [...document.querySelectorAll("script[src],link[rel=stylesheet][href]")]
        .map(el => (el.src || el.href).split("?")[0].split("/").pop())
        .filter(name => /^(?:erpclick_desk|launcher)\.v[\d.]+\.(?:js|css)$/.test(name));
    const report = {
        viewport: [innerWidth, innerHeight], screenScroll: [round(scrollX), round(scrollY)],
        themeAssets: [...new Set(assets)],
        root: geometry(document.documentElement), body: geometry(document.body),
        documentScroller: geometry(document.scrollingElement),
        main: one("body > .main-section"),
        sidebar: one("body > .body-sidebar-container"),
        sidebarPanel: one(".body-sidebar"),
        placeholder: one(".body-sidebar-placeholder"),
        dock: one("#desk-dock"),
        visibleStandardPages: Array.from(document.querySelectorAll(".page-container"))
            .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden")
            .slice(0, 3).map(page => ({
                page: geometry(page),
                body: geometry(page.querySelector(".page-body")),
                layout: geometry(page.querySelector(".layout-main")),
                wrapper: geometry(page.querySelector(".layout-main-section-wrapper")),
                results: geometry(page.querySelector(".result-container"))
            })),
        bodyChildren: Array.from(document.body.children)
            .filter(el => !["SCRIPT", "STYLE", "LINK", "TEMPLATE", "SVG"].includes(el.tagName) &&
                el.getClientRects().length && getComputedStyle(el).display !== "none")
            .slice(0, 20).map(geometry)
    };
    console.log("ERPClick layout diagnostics (no business data)\n" + JSON.stringify(report, null, 2));
    return report;
})();
