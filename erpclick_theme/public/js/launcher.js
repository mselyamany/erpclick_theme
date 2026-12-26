/* ERPClick Desk launcher — no changes to ERPNext's business views. */
(function () {
    "use strict";
    if (window.ERPClickLauncher) return;

    // RTL reading order: each group of five matches the reference layout.
    const catalog = [
        ["dashboard", "لوحة المؤشرات", "Dashboard", "نظرة عامة وتقارير الأداء", "Overview and performance", "#5135f1", "#3823d7", "LayoutDashboard"],
        ["accounting", "المحاسبة والمالية", "Accounting", "الحسابات والخزينة والتقارير", "Accounts, treasury and reports", "#009f77", "#008267", "BookOpen"],
        ["sales", "المبيعات", "Sales", "الفواتير والعروض والعملاء", "Invoices, quotations and customers", "#1766ff", "#1351e5", "TrendingUp"],
        ["pos", "نقاط البيع", "Point of Sale", "الكاشير والورديات والمبيعات", "Cashier, shifts and sales", "#ca00e6", "#b600cf", "Store"],
        ["buying", "المشتريات", "Purchasing", "فواتير الشراء والموردون", "Purchasing and suppliers", "#ef8a00", "#db7400", "ShoppingBag"],
        ["stock", "المخزون", "Inventory", "الأصناف والمستودعات والحركة", "Items, warehouses and movement", "#009c90", "#00847c", "Box"],
        ["hr", "الموارد البشرية", "Human Resources", "ملفات الموظفين والحضور", "Employees and attendance", "#009bc1", "#007eab", "UserCheck"],
        ["payroll", "الرواتب والأجور", "Payroll", "مسيرات الرواتب والاستقطاعات", "Salaries and deductions", "#8f24ef", "#7420d4", "CreditCard"],
        ["crm", "علاقات العملاء", "CRM", "العملاء المحتملون والفرص", "Leads and opportunities", "#fb0759", "#e10048", "Handshake"],
        ["manufacturing", "التصنيع", "Manufacturing", "أوامر التصنيع وقوائم المواد", "Work orders and bill of materials", "#0098dd", "#007dbe", "Factory"],
        ["projects", "المشاريع", "Projects", "المشاريع والعقود والمهام", "Projects, contracts and tasks", "#ff5900", "#e34800", "FolderKanban"],
        ["maintenance", "الصيانة", "Maintenance", "جدولة الصيانة والزيارات", "Maintenance plans and visits", "#ae18fb", "#8e0ce5", "Wrench"],
        ["healthcare", "الرعاية الصحية والاستقبال", "Healthcare & Reception", "العيادات والمعامل والمرضى", "Clinics, laboratories and patients", "#008c8f", "#006f74", "Stethoscope"],
        ["messaging", "الرسائل والتواصل", "Messaging", "إرسال الفواتير والتنبيهات", "Messages and notifications", "#00a878", "#008e63", "MessagesSquare"],
        ["zatca", "ZATCA", "ZATCA", "الفوترة الإلكترونية و XML", "E-invoicing and XML", "#00896b", "#006d58", "QrCode"],
        ["ai", "الذكاء الاصطناعي", "Artificial Intelligence", "أدوات المساعدة الذكية", "Intelligent assistant tools", "#172033", "#0e1524", "Bot"],
        ["users", "المستخدمون", "Users", "إدارة المستخدمين والصلاحيات", "Users and permissions", "#3b526a", "#293747", "ShieldCheck"],
        ["build", "البناء والتخصيص", "Build & Customize", "التطبيقات وقوالب الطباعة", "Customization and print formats", "#5332ec", "#4125d2", "Hammer"],
        ["settings", "إعدادات النظام", "System Settings", "اللغة والتنسيق والإعدادات", "Languages and configuration", "#293a51", "#182332", "Settings"],
    ].map(([id, ar, en, descriptionAr, descriptionEn, color, darkColor, icon]) => ({
        id, ar, en, descriptionAr, descriptionEn, color, darkColor, icon,
    }));

    const ui = {
        ar: {
            apps: "التطبيقات", search: "ابحث أو انتقل إلى شاشة / إجراء...", searchLabel: "البحث في النظام", searchUnavailable: "البحث غير متاح حاليًا في إعدادات النظام.",
            fullscreen: "ملء الشاشة", exitFullscreen: "الخروج من ملء الشاشة", clear: "مسح البحث", light: "الوضع الفاتح", dark: "الوضع الداكن", notifications: "الإشعارات",
            account: "حسابي", logout: "تسجيل الخروج", native: "كل التطبيقات المثبتة", profile: "قائمة المستخدم",
            unavailable: "غير متاح — التطبيق غير مثبت أو ليس لديك صلاحية",
            empty: "لا توجد تطبيقات مطابقة للبحث.", noAccess: "لا توجد تطبيقات متاحة لحسابك.",
            loading: "جاري تحميل التطبيقات...", error: "تعذر تحميل التطبيقات. حاول مرة أخرى.",
            retry: "إعادة المحاولة", refresh: "تحديث التطبيقات", launch: "فتح",
            allModules: "كل الوحدات", overview: "فتح الوحدة الرئيسية", languageError: "تعذر تغيير لغة النظام. حاول مرة أخرى.",
        },
        en: {
            apps: "Applications", search: "Search or type a command...", searchLabel: "Search system", searchUnavailable: "System search is currently unavailable.",
            fullscreen: "Full screen", exitFullscreen: "Exit full screen", clear: "Clear search", light: "Light mode", dark: "Dark mode", notifications: "Notifications",
            account: "My account", logout: "Logout", native: "All installed apps", profile: "User menu",
            unavailable: "Unavailable — not installed or access not granted",
            empty: "No matching applications.", noAccess: "No applications are available to your account.",
            loading: "Loading applications…", error: "Could not load applications. Please try again.",
            retry: "Retry", refresh: "Refresh applications", launch: "Open",
            allModules: "All modules", overview: "Open main module", languageError: "Could not change system language. Please try again.",
        },
    };

    const el = (name, className, text) => {
        const element = document.createElement(name);
        if (className) element.className = className;
        if (text !== undefined && text !== null) element.textContent = String(text);
        return element;
    };
    const svgNS = "http://www.w3.org/2000/svg";
    function icon(name, className) {
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.75");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        if (className) svg.setAttribute("class", className);
        const definition = (window.ERPClickIcons || {})[name] || [];
        definition.forEach(([tag, attrs]) => {
            const child = document.createElementNS(svgNS, tag);
            Object.entries(attrs).forEach(([key, value]) => child.setAttribute(key, value));
            svg.appendChild(child);
        });
        return svg;
    }

    function control(iconName, label, action, text) {
        const button = el("button", "ec-control");
        button.type = "button";
        button.title = label;
        button.setAttribute("aria-label", label);
        if (text) button.appendChild(el("span", "ec-control-text", text));
        if (iconName) button.appendChild(icon(iconName, "ec-small-icon"));
        button.addEventListener("click", action);
        return button;
    }

    function loadPreference(key, fallback) {
        try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; }
    }
    function storePreference(key, value) {
        try { localStorage.setItem(key, value); } catch (_) { /* private browser */ }
    }

    function mount(host, options) {
        const key = options.storageKey || "erpclick_theme";
        const state = {
            lang: options.initialLanguage != null
                ? (String(options.initialLanguage).toLowerCase().startsWith("ar") ? "ar" : "en")
                : (loadPreference(key + ":lang", "ar") === "en" ? "en" : "ar"),
            theme: loadPreference(key + ":theme", "light") === "dark" ? "dark" : "light",
            group: null, languageBusy: false, languageError: false,
            data: null, loading: false, error: false, shown: false, loadedAt: 0,
        };

        const root = el("section", "erpclick-root");
        root.hidden = true;
        root.setAttribute("aria-label", "ERPClick");
        const header = el("header", "ec-header");
        const brand = el("div", "ec-brand");
        const mark = el("img", "ec-brand-mark");
        mark.src = options.logo || "/assets/erpclick_theme/images/erp-click.png";
        mark.alt = "ERPClick";
        const brandText = el("div", "ec-brand-text");
        const heading = el("span", "ec-header-title");
        brandText.appendChild(heading);
        brand.append(mark, brandText);

        // The toolbar search is the real native Frappe AwesomeBar.
        // A button, not a second input/independent module search.
        const searchBox = el("button", "ec-search");
        searchBox.type = "button";
        searchBox.appendChild(icon("Search", "ec-search-icon"));
        const search = el("span", "ec-search-input");
        searchBox.appendChild(search);
        const shortcut = el("kbd", "ec-shortcut", "Ctrl K");
        searchBox.appendChild(shortcut);
        searchBox.setAttribute("aria-haspopup", "dialog");
        searchBox.addEventListener("click", () => {
            const opened = options.openSearch?.();
            if (opened === false || !options.openSearch) {
                // Native search may be intentionally disabled or still starting.
                // Do not return misleading, icon-only results.
                search.textContent = t("searchUnavailable");
                searchBox.title = t("searchUnavailable");
                searchBox.setAttribute("aria-label", t("searchUnavailable"));
            }
        });

        const actions = el("div", "ec-actions");
        const main = el("main", "ec-main");
        const center = el("div", "ec-center");
        const grid = el("div", "ec-grid");
        const feedback = el("div", "ec-feedback");
        feedback.setAttribute("role", "status");
        feedback.setAttribute("aria-live", "polite");
        const groupHeader = el("div", "ec-group-header");
        groupHeader.hidden = true;
        const back = el("button", "ec-group-back");
        back.type = "button";
        back.addEventListener("click", () => {
            state.group = null;
            renderGrid();
        });
        const groupTitle = el("h2", "ec-group-title");
        groupHeader.append(back, groupTitle);
        const languageFeedback = el("div", "ec-language-feedback");
        languageFeedback.setAttribute("role", "status");
        languageFeedback.hidden = true;
        center.append(languageFeedback, groupHeader, grid, feedback);
        main.appendChild(center);
        header.append(brand, searchBox, actions);
        root.append(header, main);
        host.appendChild(root);

        function t(phrase) {
            return ui[state.lang][phrase] || phrase;
        }

        function closeMenu() {
            const menu = actions.querySelector(".ec-profile-menu");
            const trigger = actions.querySelector(".ec-profile");
            if (menu) menu.hidden = true;
            if (trigger) trigger.setAttribute("aria-expanded", "false");
        }

        function renderToolbar() {
            root.dir = state.lang === "ar" ? "rtl" : "ltr";
            root.lang = state.lang;
            root.dataset.theme = state.theme;
            heading.textContent = "ERPClick";
            search.textContent = t("search");
            searchBox.title = t("searchLabel");
            searchBox.setAttribute("aria-label", t("searchLabel"));
            actions.replaceChildren();

            const language = control("Languages", state.lang === "ar" ? "English" : "العربية", async () => {
                if (state.languageBusy) return;
                const next = state.lang === "ar" ? "en" : "ar";
                state.languageError = false;
                if (options.changeLanguage) {
                    state.languageBusy = true;
                    renderToolbar();
                    try {
                        await options.changeLanguage(next);
                    } catch (error) {
                        console.warn("ERPClick language:", error);
                        state.languageError = true;
                        return;
                    } finally {
                        state.languageBusy = false;
                        renderToolbar();
                    }
                }
                state.lang = next;
                storePreference(key + ":lang", next);
                renderToolbar();
                renderGrid();
            }, state.lang === "ar" ? "EN" : "عربي");
            language.classList.add("ec-language");
            language.disabled = state.languageBusy;
            languageFeedback.hidden = !state.languageError;
            languageFeedback.textContent = state.languageError ? t("languageError") : "";
            const appearance = control(state.theme === "dark" ? "Sun" : "Moon",
                state.theme === "dark" ? t("light") : t("dark"), () => {
                    state.theme = state.theme === "dark" ? "light" : "dark";
                    storePreference(key + ":theme", state.theme);
                    renderToolbar();
                });
            actions.append(language, appearance);
            if (document.fullscreenEnabled) {
                const fullscreen = control(document.fullscreenElement ? "Minimize2" : "Maximize2",
                    document.fullscreenElement ? t("exitFullscreen") : t("fullscreen"), async () => {
                        try {
                            if (document.fullscreenElement) await document.exitFullscreen();
                            else await document.documentElement.requestFullscreen();
                        } catch (error) {
                            console.warn("ERPClick fullscreen:", error);
                        }
                    });
                fullscreen.classList.add("ec-fullscreen");
                actions.appendChild(fullscreen);
            }
            if (state.data && state.data.notifications_route) {
                actions.appendChild(control("Bell", t("notifications"),
                    () => options.navigate(state.data.notifications_route)));
            }
            const profileContainer = el("div", "ec-profile-container");
            const profile = el("button", "ec-profile");
            profile.type = "button";
            profile.setAttribute("aria-haspopup", "menu");
            profile.setAttribute("aria-expanded", "false");
            profile.setAttribute("aria-label", t("profile"));
            const displayName = state.data && (state.data.full_name || state.data.user) || "ERPClick";
            const avatar = el("span", "ec-avatar", Array.from(displayName.trim())[0]?.toUpperCase() || "E");
            profile.append(avatar, el("span", "ec-profile-name", displayName), icon("ChevronDown", "ec-small-icon"));
            const menu = el("div", "ec-profile-menu");
            menu.hidden = true;
            menu.setAttribute("role", "menu");
            const menuItem = (iconName, label, action) => {
                const button = el("button", "ec-menu-item");
                button.type = "button";
                button.setAttribute("role", "menuitem");
                button.append(icon(iconName, "ec-small-icon"), el("span", "", label));
                button.addEventListener("click", () => { closeMenu(); action(); });
                return button;
            };
            if (state.data && state.data.user) {
                menu.appendChild(menuItem("UserRound", t("account"),
                    () => options.navigate(["Form", "User", state.data.user])));
            }
            menu.appendChild(menuItem("RotateCw", t("refresh"), () => load(true)));
            if (options.openNative) {
                menu.appendChild(menuItem("ExternalLink", t("native"), options.openNative));
            }
            if (options.logout) {
                menu.appendChild(menuItem("LogOut", t("logout"), options.logout));
            }
            profile.addEventListener("click", () => {
                const opening = menu.hidden;
                menu.hidden = !opening;
                profile.setAttribute("aria-expanded", String(opening));
                if (opening) menu.querySelector("button")?.focus();
            });
            profileContainer.append(profile, menu);
            actions.appendChild(profileContainer);
        }

        function renderGrid() {
            grid.replaceChildren();
            feedback.replaceChildren();
            groupHeader.hidden = true;
            if (state.loading && !state.data) {
                const indicator = el("span", "ec-spinner");
                indicator.setAttribute("aria-hidden", "true");
                feedback.append(indicator, el("span", "", t("loading")));
                return;
            }
            if (state.error && !state.data) {
                feedback.appendChild(el("span", "", t("error")));
                const retry = el("button", "ec-retry", t("retry"));
                retry.type = "button";
                retry.addEventListener("click", () => load(true));
                feedback.appendChild(retry);
                return;
            }
            if (!state.data) return;
            const routes = {...(state.data.routes || {})};
            // Native permission-filtered modules: display each child in its
            // parent group, but keep its actual route and searchable label.
            const colors = [["#4f46e5","#3730a3"],["#0891b2","#0e7490"],["#0d9488","#0f766e"],["#d97706","#b45309"]];
            const validWorkspace = w => w && typeof w.id === "string" && w.id.startsWith("workspace:") &&
                Array.isArray(w.route) && w.route.length === 2 && w.route[0] === "Workspaces";
            const makeWorkspace = (w, i) => {
                routes[w.id] = w.route;
                const [color, darkColor] = colors[i % colors.length];
                return {id: w.id, ar: w.title_ar || w.title, en: w.title,
                    descriptionAr: "", descriptionEn: "", color, darkColor,
                    icon: (window.ERPClickIcons || {})[w.icon] ? w.icon : "Folder"};
            };
            const extras = (Array.isArray(state.data.extra_modules) ? state.data.extra_modules : [])
                .filter(validWorkspace).map(makeWorkspace);
            const top = catalog.concat(extras);
            const groups = {};
            for (const parent of top) {
                const list = state.data.module_children?.[parent.id];
                if (Array.isArray(list)) {
                    groups[parent.id] = list.filter(validWorkspace).map(makeWorkspace);
                }
            }
            const active = top.find(item => item.id === state.group && groups[item.id]?.length);
            if (!active) state.group = null;
            let shown;
            if (active) {
                groupHeader.hidden = false;
                back.replaceChildren(icon(state.lang === "ar" ? "ArrowRight" : "ArrowLeft", "ec-small-icon"),
                    el("span", "", t("allModules")));
                groupTitle.textContent = active[state.lang];
                shown = [];
                if (routes[active.id]) {
                    const id = "overview:" + active.id;
                    routes[id] = routes[active.id];
                    shown.push({...active, id, ar: ui.ar.overview, en: ui.en.overview,
                        descriptionAr: active.ar, descriptionEn: active.en});
                }
                shown.push(...groups[active.id]);
            } else {
                shown = top.filter(item => routes[item.id] || groups[item.id]?.length);
            }
            if (!shown.length) {
                feedback.textContent = t("noAccess");
                return;
            }
            for (const item of shown) {
                const label = item[state.lang];
                const description = state.lang === "ar" ? item.descriptionAr : item.descriptionEn;
                const nativePanel = !state.group && state.data.module_panels?.[item.id];
                const isGroup = !state.group && Boolean(groups[item.id]?.length);
                const available = isGroup || (Array.isArray(routes[item.id]) && routes[item.id].length);
                const button = el("button", "ec-tile");
                button.type = "button";
                button.dataset.tile = item.id;
                button.setAttribute("aria-label", label + (available ? (description ? " — " + description : "") : " — " + t("unavailable")));
                button.title = available ? description : t("unavailable");
                if (!available) {
                    button.disabled = true;
                    button.classList.add("is-unavailable");
                    button.setAttribute("aria-disabled", "true");
                } else {
                    button.addEventListener("click", () => {
                        if (nativePanel?.entry_route && options.openModule) {
                            options.openModule(item.id, nativePanel.entry_route);
                        } else if (isGroup) {
                            state.group = item.id;
                            renderGrid();
                        } else options.navigate(routes[item.id]);
                    });
                }
                const tileIcon = el("span", "ec-tile-icon");
                tileIcon.style.setProperty("--ec-icon-start", item.color);
                tileIcon.style.setProperty("--ec-icon-end", item.darkColor);
                tileIcon.appendChild(icon(item.icon, "ec-tile-svg"));
                const text = el("span", "ec-tile-label", label);
                text.dir = "auto";
                const detail = el("span", "ec-tile-description", description);
                detail.dir = "auto";
                button.append(tileIcon, text, detail);
                grid.appendChild(button);
            }
        }

        async function load(force = false) {
            if (state.loading) return;
            if (!force && state.data && Date.now() - state.loadedAt < 30000) return;
            state.loading = true;
            state.error = false;
            renderGrid();
            try {
                const result = await options.fetchData();
                if (!result || typeof result.routes !== "object" || !result.routes) {
                    throw new Error("Invalid ERPClick launcher response");
                }
                state.data = result;
                state.loadedAt = Date.now();
            } catch (error) {
                console.warn("ERPClick launcher:", error);
                state.error = true;
                // Never keep stale navigation permissions after a failed refresh.
                state.data = null;
            } finally {
                state.loading = false;
                renderToolbar();
                renderGrid();
            }
        }

        root.addEventListener("click", (event) => {
            if (!event.target.closest(".ec-profile-container")) closeMenu();
        });
        document.addEventListener("fullscreenchange", () => {
            if (!root.hidden) renderToolbar();
        });
        document.addEventListener("keydown", (event) => {
            // Ctrl/Cmd+K and Ctrl/Cmd+G belong to Frappe. Do not intercept
            // them or create a second keyboard handler/search dialog.
            if (root.hidden || document.body.classList.contains("modal-open")) return;
            if (event.key === "Escape") {
                closeMenu();
                if (state.group) {
                    state.group = null;
                    renderGrid();
                }
            }
        });

        renderToolbar();
        renderGrid();
        return {
            show() {
                root.hidden = false;
                document.body.classList.add("erpclick-launcher-active");
                if (!state.shown) {
                    state.shown = true;
                    load();
                } else if (!state.loading) {
                    load();
                    renderGrid();
                }
            },
            hide() {
                root.hidden = true;
                state.group = null;
                closeMenu();
                document.body.classList.remove("erpclick-launcher-active");
            },
            refresh() { return load(true); },
            root,
        };
    }

    window.ERPClickLauncher = { mount, catalog };
})();
