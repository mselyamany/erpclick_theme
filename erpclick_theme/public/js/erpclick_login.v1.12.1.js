/* ERPClick login presentation, native Frappe authentication remains intact.
 * No credentials read, stored, intercepted, or sent by this component. */
(function () {
    "use strict";
    if (!/^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?login\/?$/.test(location.pathname)) return;
    if (window.ERPClickLogin) return;
    const LOGO = "/assets/erpclick_theme/images/erp-click.png";
    const HOME = "/desk/desktop";
    let localeRedirectPending = false;
    const paths = {
        lock: [["rect",{x:5,y:10,width:14,height:11,rx:2}],["path",{d:"M8 10V7a4 4 0 0 1 8 0v3"}]],
        user: [["circle",{cx:12,cy:8,r:3.5}],["path",{d:"M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"}]],
        phone: [["path",{d:"M9 3H6a2 2 0 0 0-2 2c0 8.3 6.7 15 15 15a2 2 0 0 0 2-2v-3l-5-2-2 2a12 12 0 0 1-5-5l2-2-2-5z"}]]
    };

    function explicitRedirect() {
        const q = new URLSearchParams(location.search);
        return Boolean(q.get("redirect-to") || q.get("redirect_to") || q.get("redirect"));
    }

    function englishLogin() {
        // Frappe's own _lang request argument has highest locale priority.
        // Use it only for this page; never change global or User language.
        if (localeRedirectPending) return true;
        const lang = document.documentElement?.lang || "";
        if (!lang || /^en(?:-|$)/i.test(lang)) return false;
        if (typeof URL !== "function" || !location.href || typeof location.replace !== "function") return false;
        const url = new URL(location.href);
        if (url.searchParams.get("_lang") === "en") return false; // no reload loop
        url.searchParams.set("_lang","en");
        localeRedirectPending = true;
        location.replace(url.href);
        return true;
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className || "";
        if (text !== undefined) node.textContent = text;
        return node;
    }
    function icon(name, className) {
        const ns="http://www.w3.org/2000/svg";
        const svg=document.createElementNS(ns,"svg");
        for (const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",
            "stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",class:className||""})) svg.setAttribute(k,v);
        for (const [tag,attrs] of paths[name] || []) {
            const child=document.createElementNS(ns,tag);
            for (const [k,v] of Object.entries(attrs)) child.setAttribute(k,v);
            svg.appendChild(child);
        }
        return svg;
    }

    function decorateShell() {
        const shell=document.querySelector(".page-content-wrapper");
        if (!shell || !shell.querySelector("main") || !shell.querySelector(".login-content")) return;
        shell.classList.add("ec-login-shell");
        shell.dir="ltr";
        // No separate header or footer brand: identity belongs inside the
        // native card. Remove stale decoration if the page was hot-reloaded.
        for (const node of shell.querySelectorAll(".ec-login-header, .ec-login-footer")) {
            node.remove();
        }
    }

    function decorateForm(form) {
        // Use the original field and form. Native Frappe submits the same
        // login_email and login_password fields, with no new authentication API.
        const input=form.querySelector("#login_email");
        const pwd=form.querySelector("#login_password");
        if (!input || !pwd || form.querySelector(".ec-login-mode")) return;
        const label=form.querySelector('label[for="login_email"]');
        const passwordLabel=form.querySelector('label[for="login_password"]');
        if (!label || !input.parentNode) return;
        const phone=document.body.classList.contains("erpclick-phone-login");
        const username=document.body.classList.contains("erpclick-username-login");
        const title=username ? "Email or username" : "Email";
        const emailPlaceholder=username ? "Enter your email or username" : "Enter your email";
        const head=form.closest(".login-content")?.querySelector(".page-card-head");
        const subtitle=head?.querySelector(".page-card-subtitle");
        const mark=icon("user","ec-login-field-icon");
        input.parentNode.appendChild(mark);
        if (pwd.parentNode) pwd.parentNode.appendChild(icon("lock","ec-login-field-icon"));
        if (passwordLabel) passwordLabel.textContent="Password";
        function apply(mode, focus) {
            const isPhone=mode==="phone";
            label.textContent=isPhone?"Phone number":title;
            input.placeholder=isPhone?"Enter your phone number":emailPlaceholder;
            input.setAttribute("inputmode",isPhone?"tel":username?"text":"email");
            // Keep input type=text, field name, value and autocomplete native.
            mark.setAttribute("data-mode",mode);
            const replacement=icon(isPhone?"phone":"user","ec-login-field-icon");
            mark.replaceChildren(...Array.from(replacement.childNodes));
            if (subtitle) subtitle.textContent=isPhone?"Enter your registered phone number and password.":"Enter your account details to continue.";
            if (bar) {
                for (const button of bar.querySelectorAll("button")) {
                    button.setAttribute("aria-pressed",String(button.dataset.mode===mode));
                }
            }
            if (focus) input.focus();
        }
        // Add the choice only when the native server setting permits phone
        // login. Do not advertise username login if it is disabled.
        let bar=null;
        if (phone) {
            bar=el("div","ec-login-mode");
            bar.setAttribute("role","group");
            bar.setAttribute("aria-label","Sign-in method");
            for (const [mode,text,name] of [["account",title,"user"],["phone","Phone number","phone"]]) {
                const button=el("button","ec-login-mode-btn");
                button.type="button";button.dataset.mode=mode;
                button.append(icon(name,"ec-login-mode-icon"),el("span","",text));
                button.addEventListener("click",()=>apply(mode,true));
                bar.append(button);
            }
            const body=form.querySelector(".page-card-body");
            if (body) form.insertBefore(bar,body);
        }
        form.classList.add("ec-login-decorated");
        const primary=form.querySelector('button[type="submit"][data-variant="solid"]') ||
            form.querySelector("button[type=submit].btn-login");
        if (primary && !primary.hasAttribute("aria-busy")) primary.textContent="Sign in";
        apply("account",false);
    }

    function applyBranding() {
        if (!document.body) return;
        document.body.classList.add("erpclick-login");
        document.title="ERPClick | Login";
        for (const item of document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')) {
            item.href=LOGO;item.type="image/png";
        }
        decorateShell();
        // Brand only native login/forgot/signup/email-link cards. Do not touch
        // OAuth provider icons, OTP messages or any native validation banner.
        for (const head of document.querySelectorAll(".page-card-head")) {
            const card=head.closest(".login-content");
            if (!card) continue;
            head.classList.add("ec-login-card-head");
            if (card.querySelector(".form-login")) card.classList.add("ec-login-primary-card");
            // Retain the native img element when available; move it beside the
            // wordmark rather than rendering a second logo. Never touch auth.
            let brand=head.querySelector(".ec-login-brand");
            let mark=brand?.querySelector("img") || head.querySelector("img.app-logo");
            if (!mark) mark=el("img","app-logo");
            mark.src=LOGO;mark.alt="";
            mark.classList.add("erpclick-login-logo");
            mark.width=49;mark.height=49;
            if (!brand) {
                brand=el("div","ec-login-brand");
                brand.append(mark,el("strong","ec-login-brand-name","ERPClick"));
                head.prepend(brand);
            }
            // A former release used a separate lock above Sign In.
            for (const lock of head.querySelectorAll(".ec-login-lock")) lock.remove();
        }
        for (const form of document.querySelectorAll(".form-login")) {
            if (form.classList.contains("ec-login-decorated") || form.querySelector(".ec-login-mode")) continue;
            decorateForm(form);
        }
    }

    function attachSuccessRoute() {
        const handlers=window.login && window.login.login_handlers;
        if (!handlers || typeof handlers[200]!=="function") return false;
        if (handlers[200].__erpclickHome) return true;
        const native=handlers[200];
        const branded=function(data,...args) {
            // Retain native OTP, Website User, explicit redirect and all
            // success/error logic; only the normal Desk destination changes.
            if (data && data.message==="Logged In" && !explicitRedirect() && !data.redirect_to) {
                data={...data,home_page:HOME};
            }
            return native.call(this,data,...args);
        };
        branded.__erpclickHome=true;
        handlers[200]=branded;
        return true;
    }

    function init() {
        if (englishLogin()) return;
        applyBranding();
        attachSuccessRoute();
    }
    window.ERPClickLogin={init,attachSuccessRoute,englishLogin};
    if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true});
    else init();
    if (window.jQuery) window.jQuery(document).on("login_rendered.erpclick",init);
    window.addEventListener("load",init,{once:true});
})();
