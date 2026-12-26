/* ERPClick is a theme on native Desk/Home, not a separate application.
 * Only navigation metadata and the native landing page presentation change.
 */
(function () {
    "use strict";
    if (window.ERPClickDesk) return;

    const APP = "erpnext";
    const THEME = "erpclick_theme";
    const TITLE = "ERPClick";
    const LOGO = "/assets/erpclick_theme/images/erp-click.png";
    let launcher;
    let bypass = "";
    let attempts = 0;
    let bound = false;
    let lastRoute = "";
    let firstRoute = true;
    let catalogData = null;
    let catalogPromise = null;
    let catalogAttemptAt = 0;
    let activeModule = null;

    function isEnabled() {
        // This script is served from the installed theme hook. An absent key
        // in a cached boot payload must not silently turn the theme off.
        const boot = window.frappe?.boot;
        if (!boot || boot.setup_complete === false || boot.setup_complete === 0 ||
            window.frappe?.session?.user === "Guest") return false;
        return boot.erpclick_theme?.replace_desktop !== false &&
            boot.erpclick_theme?.replace_desktop !== 0;
    }

    function currentRoute() {
        return window.frappe && typeof frappe.get_route === "function"
            ? frappe.get_route() || [] : [];
    }

    function landingKind(route) {
        if (!Array.isArray(route)) return "";
        const one = String(route[0] || "").toLowerCase();
        if (route.length === 1 && one === "desktop") return "desktop";
        if (route.length === 1 && one === "home") return "home";
        if (route.length === 2 && one === "workspaces" &&
            String(route[1] || "").toLowerCase() === "home") return "home";
        return "";
    }

    function brandRows(rows, kind) {
        if (!Array.isArray(rows)) return rows;
        const id = kind === "desk" ? "app_name" : "name";
        return rows.filter(row => row && row[id] !== THEME).map(row => {
            if (!isEnabled() || row[id] !== APP) return row;
            return kind === "desk"
                ? {...row, app_title: TITLE, app_logo_url: LOGO}
                : {...row, title: TITLE, logo: LOGO};
        });
    }

    function nativeIcon(row) {
        return row && row.icon_type === "App" &&
            (row.app === APP || (!row.app && row.label === "ERPNext"));
    }

    function legacyIcon(row) {
        return row && row.icon_type === "App" &&
            (row.app === THEME || (!row.app && row.label === TITLE &&
                /^\/(?:app|desk)\/erpclick\/?$/.test(row.link || "")));
    }

    function brandIconRows(rows) {
        if (!Array.isArray(rows)) return rows;
        const nativeLabels = new Set(rows.filter(nativeIcon).map(row => row.label));
        const oldLabels = new Set(rows.filter(legacyIcon).map(row => row.label));
        return rows.filter(row => !legacyIcon(row)).map(row => {
            if (isEnabled() && nativeIcon(row)) return {...row, label: TITLE, logo_url: LOGO, icon_image: LOGO};
            if (isEnabled() && nativeLabels.has(row.parent_icon)) return {...row, parent_icon: TITLE};
            if (oldLabels.has(row.parent_icon) && !nativeLabels.has(row.parent_icon)) return {...row, parent_icon: null};
            return row;
        });
    }

    function syncBootBrand() {
        const boot = frappe.boot;
        if (!boot) return;
        if (isEnabled() && boot.navbar_settings) {
            boot.navbar_settings.app_logo = LOGO;
        }
        if (Array.isArray(boot.app_data)) boot.app_data = brandRows(boot.app_data, "desk");
        if (Array.isArray(boot.desktop_icons)) boot.desktop_icons = brandIconRows(boot.desktop_icons);
        // Frappe sessions fills this after extend_bootinfo on v16.
        if (boot.apps_data && Array.isArray(boot.apps_data.apps)) {
            boot.apps_data.apps = brandRows(boot.apps_data.apps, "apps");
        }

        // When the current v16 sidebar resolves an app's landing via its dock,
        // prefer the native desktop for the existing ERPNext app only.
        const sidebar = frappe.app && frappe.app.sidebar;
        if (sidebar && typeof sidebar.app_landing_route === "function" &&
            !sidebar.__erpclickLandingWrapped) {
            const original = sidebar.app_landing_route;
            sidebar.app_landing_route = function (app, ...args) {
                if (isEnabled() && app && app.app_name === APP) return "/desk/desktop";
                return original.call(this, app, ...args);
            };
            sidebar.__erpclickLandingWrapped = true;
        }
        // A server refresh can replace boot.app_data. Brand switcher output at
        // read time as well, without wrapping any business resource.
        const utils = frappe.utils;
        if (utils && typeof utils.get_apps_screen_apps === "function" &&
            !utils.__erpclickAppsWrapped) {
            const original = utils.get_apps_screen_apps;
            utils.get_apps_screen_apps = function (...args) {
                return brandRows(original.apply(this, args), "desk");
            };
            utils.__erpclickAppsWrapped = true;
        }
    }

    function moduleKey() { return "erpclick_theme:module:" + (frappe.session?.user || "user"); }
    function rememberModule(id) {
        activeModule = id;
        try { sessionStorage.setItem(moduleKey(),id); } catch (_) { /* browser privacy */ }
    }
    function openModule(id, route) {
        rememberModule(id);
        return navigate(route);
    }
    function getCatalog(force = false) {
        if (catalogPromise) return catalogPromise;
        if (!force && catalogData && Date.now() - catalogAttemptAt < 30000) return Promise.resolve(catalogData);
        catalogAttemptAt = Date.now();
        catalogPromise = Promise.resolve().then(()=>frappe.call("erpclick_theme.api.get_launcher_data"))
            .then(response => { catalogData=response.message; return catalogData; })
            .catch(error=>{catalogData=null;throw error;})
            .finally(()=>{catalogPromise=null;syncInterior();});
        return catalogPromise;
    }

    function navigate(route) {
        if (!Array.isArray(route) || !route.length) return;
        // Dashboard can resolve to the real Home workspace. It must open
        // successfully even though Home is normally the themed landing.
        const target = landingKind(route);
        if (target) bypass = target;
        if (launcher && target && target === landingKind(currentRoute())) launcher.hide();
        return frappe.set_route(route);
    }

    function openSystemSearch() {
        // Use the already initialized native search, never a duplicate
        // AwesomeBar instance, custom endpoint or permission bypass.
        const setting = frappe.boot?.desk_settings?.search_bar;
        const enabled = ![false, 0, "0", "false"].includes(setting);
        const bar = frappe.app?.awesome_bar;
        if (enabled && typeof bar?.open === "function") {
            if (!bar.is_open?.()) bar.open();
            return true;
        }
        if (enabled) {
            // Early v16 attaches the native handler directly to this trigger;
            // newer v16 delegates the click to document.
            const trigger = document.querySelector?.("#navbar-modal-search") ||
                document.querySelector?.(".navbar-modal-search-mobile");
            if (trigger && typeof trigger.click === "function") {
                trigger.click();
                return true;
            }
        }
        // Native Global Search is independently available on supported Desk
        // releases. Respect existing global search settings and permissions.
        const global = frappe.searchdialog?.search;
        if (typeof global?.open_global_search_dialog === "function") {
            global.open_global_search_dialog("");
            return true;
        }
        return false;
    }

    function show() {
        if (!window.ERPClickLauncher || !document.body) return;
        if (!launcher) {
            const host = document.createElement("div");
            host.className = "erpclick-native-theme-host";
            document.body.appendChild(host);
            launcher = window.ERPClickLauncher.mount(host, {
                fetchData: () => getCatalog(true),
                openModule,
                openSearch: openSystemSearch,
                initialLanguage: frappe.boot?.lang || frappe.boot?.user?.language || "en",
                changeLanguage: async language => {
                    const response = await frappe.call({
                        method: "erpclick_theme.api.set_language",
                        args: { language },
                        type: "POST",
                    });
                    if (response.message?.language !== language) throw new Error("Language update failed");
                    window.location.reload();
                },
                navigate,
                logout: () => frappe.app.logout(),
                logo: LOGO,
                storageKey: "erpclick_theme:" + (frappe.session?.user || "user"),
            });
        }
        launcher.show();
    }

    function syncInterior() {
        const enabled = isEnabled();
        const launcherVisible = Boolean(launcher && !launcher.root.hidden);
        const route = currentRoute();
        if (!activeModule) {
            try { activeModule=sessionStorage.getItem(moduleKey()); } catch (_) { /* privacy */ }
        }
        // On a deep link or browser refresh obtain the same permission-filtered
        // navigation metadata. Do not poll the server on every DOM update.
        if (enabled && !launcherVisible && route.length && !catalogData && !catalogPromise &&
            Date.now() - catalogAttemptAt > 30000 && window.ERPClickModulePanel) {
            getCatalog().catch(()=>{});
        }
        window.ERPClickInterior?.sync({
            enabled, launcherVisible, route,
            language: frappe.boot?.lang || frappe.boot?.user?.language || "en",
            goHome: () => window.ERPClickDesk.openHome(),
            data: catalogData, preferred: activeModule,
            navigate: (route,id) => openModule(id,route),
        });
    }

    function onRouteChange() {
        syncBootBrand();
        const route = currentRoute();
        const here = landingKind(route);
        lastRoute = JSON.stringify(route);
        if (!isEnabled()) {
            if (launcher) launcher.hide();
            syncInterior();
            return;
        }
        // On a normal sign-in the native login success handler and the server
        // session hook land here. A bare desk URL should also show modules.
        if (firstRoute && route.length) {
            firstRoute = false;
            const path = typeof location !== "undefined" ? location.pathname : "";
            const bare = /^\/(?:desk|app|apps)\/?$/.test(path);
            if (bare && !here) {
                bypass = "";
                frappe.set_route("desktop");
                return;
            }
        }
        if (here && bypass !== here) {
            bypass = "";
            show();
            if (typeof document.title === "string") document.title = "ERPClick";
        } else {
            if (launcher) launcher.hide();
            if (here !== bypass) bypass = "";
        }
        syncInterior();
    }

    function ensureDesktop() {
        if (!isEnabled()) return;
        const here = landingKind(currentRoute());
        // Frappe can call the native Page's on_page_show before router
        // observers run. Treat its own page hook as a reliable mount signal.
        if (here && here !== "desktop") return;
        bypass = "";
        syncBootBrand();
        show();
        if (typeof document.title === "string") document.title = "ERPClick";
        syncInterior();
    }

    function bind() {
        if (!window.frappe || !frappe.boot || !frappe.router ||
            typeof frappe.router.on !== "function" || !window.ERPClickLauncher) {
            if (++attempts < 150) setTimeout(bind, 100);
            return;
        }
        if (!bound) {
            bound = true;
            frappe.router.on("change", onRouteChange);
        }
        onRouteChange();
        // Native Frappe router startup fires jQuery app_ready. Also handle
        // asynchronous or delayed initial routes and browser back/forward.
        if (window.jQuery) {
            window.jQuery(document).on("app_ready.erpclick startup.erpclick", onRouteChange);
            window.jQuery(document).on("page-change.erpclick", syncInterior);
        }
        const observe = () => {
            const route = JSON.stringify(currentRoute());
            if (route !== lastRoute) onRouteChange();
            else syncInterior();
        };
        if (typeof window.addEventListener === "function") window.addEventListener("popstate", () => setTimeout(observe, 0));
        if (typeof setInterval === "function") setInterval(observe, 500);
        // Some builds construct the sidebar after the router.
        let retries = 0;
        const settle = () => {
            syncBootBrand();
            if (!frappe.app?.sidebar && ++retries < 50) setTimeout(settle, 100);
        };
        settle();
    }

    window.ERPClickDesk = {
        navigate,
        openSystemSearch,
        ensureDesktop,
        brandIconRows,
        // Legacy page/bookmarks open the native landing, not a new app.
        openHome() {
            bypass = "";
            if (landingKind(currentRoute()) === "desktop") onRouteChange();
            else return frappe.set_route("desktop");
        },
        landingKind,
        syncBootBrand,
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bind, { once: true });
    } else {
        bind();
    }
})();
