/* One contextual menu in the genuine Frappe v16 sidebar container.
 * Native controls remain mounted, including the user menu and utility band.
 * No page padding, second rail, fabricated links, or business API calls. */
(function () {
    "use strict";
    if (window.ERPClickRail) return;
    const LOGO = "/assets/erpclick_theme/images/erp-click.png";
    const matches = (a,b) => window.ERPClickModulePanel.routeMatches(a,b);
    const same = (a,b) => window.ERPClickModulePanel.sameDestination(a,b);
    const valid = r => Array.isArray(r) && r.length > 0 && r.every(v => typeof v === "string" && v.length);
    const norm = v => String(v || "").trim().toLowerCase().replace(/[-_]+/g," ").replace(/\s+/g," ");
    const routeKey = r => JSON.stringify(r.map(norm).concat(norm(r[0]) === "list" && r.length === 2 ? ["list"] : []));
    let mounted = null, shell = null, sidebar = null, signature = "", latestState = null;
    let activeModule = "", nativeMode = false, manualNativeModule = null, compact = false;
    let openGroups = new Map(), query = "";
    const tr = (ar,a,e) => ar?a:e;

    function items(data,catalog) {
        if (!data) return [];
        const used = new Set(), list = [];
        function add(meta,route) {
            const entry = data.module_panels?.[meta.id]?.entry_route;
            if (!meta?.id || !valid(route) || used.has(meta.id)) return;
            used.add(meta.id);
            list.push({...meta,route:valid(entry)?entry:route,originalRoute:route});
        }
        for (const meta of catalog || []) {
            add(meta,data.routes?.[meta.id] || data.module_panels?.[meta.id]?.entry_route ||
                data.module_children?.[meta.id]?.[0]?.route);
        }
        for (const w of data.extra_modules || []) {
            if (!w?.id?.startsWith("workspace:") || w.route?.[0] !== "Workspaces") continue;
            add({id:w.id,ar:w.title_ar||w.title,en:w.title,icon:w.icon||"Folder"},w.route);
        }
        return list;
    }
    function selected(list,data,route,preferred) {
        const panel=window.ERPClickModulePanel.choose(data,route,preferred);
        const parent=list.find(item=>item.id===panel?.id ||
            (data?.module_children?.[item.id]||[]).some(w=>w.id===panel?.id));
        if(parent) return parent.id;
        const candidates=list.filter(item=>matches(route,item.route)||matches(route,item.originalRoute)||
            (data?.module_children?.[item.id]||[]).some(w=>matches(route,w.route)));
        return (candidates.find(item=>item.id===preferred)||candidates[0])?.id || "";
    }
    function linksFor(data,item) {
        if(!item) return [];
        const seen=new Set(), result=[];
        function add(link) {
            if(!valid(link?.route)) return;
            const key=routeKey(link.route);
            if(!seen.has(key)) {seen.add(key); result.push(link);}
        }
        const panel=data.module_panels?.[item.id];
        for(const link of panel?.links||[]) add(link);
        if(!result.length) add({route:item.originalRoute,ar:item.ar,en:item.en,icon:item.icon});
        for(const child of data.module_children?.[item.id]||[]) {
            add({route:child.route,ar:child.title_ar||child.title,en:child.title,icon:child.icon});
            for(const link of data.module_panels?.[child.id]?.links||[]) add(link);
        }
        return result;
    }
    const masters=new Set(["account","cost center","bank account","customer","customer group","supplier","supplier group","item","item group","warehouse","price list","employee","department","contact","lead","patient","healthcare practitioner","project type","workstation","role","user","role profile","user permission","salary structure","salary component"]);
    function category(link) {
        const kind=norm(link.route[0]), target=norm(link.route[1]), label=norm(link.en);
        if(kind==="workspaces" || kind==="workspace") return "overview";
        if(kind.includes("report") || (kind==="list" && norm(link.route[2]).includes("report"))) return "reports";
        if(/\b(settings?|setup|configuration|custom field|client script|server script|print format|property setter|workflow|profile)\b/.test(target+" "+label)) return "settings";
        if(masters.has(target) || /\b(group|type|template|master)\b/.test(target)) return "masters";
        return "transactions";
    }
    const groupLabels={
        overview:["نظرة عامة","Overview"],transactions:["المعاملات","Transactions"],
        masters:["البيانات الأساسية","Master data"],reports:["التقارير","Reports"],settings:["الإعدادات","Settings"]
    };
    function el(tag,cls,label) {
        const n=document.createElement(tag);n.className=cls||"";if(label!==undefined)n.textContent=label;return n;
    }
    function icon(name) {
        const ns="http://www.w3.org/2000/svg", svg=document.createElementNS(ns,"svg");
        for(const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))svg.setAttribute(k,v);
        const icons=window.ERPClickIcons||{};
        for(const [tag,attrs] of icons[name]||icons[{Users:"UserRound",ClipboardList:"FileText",List:"FileText",Tags:"ShoppingBag",Truck:"Box"}[name]]||icons.Folder||[]){
            const child=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))child.setAttribute(k,v);svg.appendChild(child);
        }
        return svg;
    }
    function button(cls,label,fn) {
        const b=el("button",cls,label);b.type="button";if(fn)b.addEventListener("click",fn);return b;
    }
    const viewportClasses=["ec-unified-nav","ec-viewport-rtl","ec-viewport-compact"];
    // Scope the viewport contract to the same successful native sidebar mount.
    // Never reset main vertical scroll: lists/forms must retain normal scrolling.
    function lockViewport(ar,main) {
        const body=document.body, html=document.documentElement;
        const first=!body.classList.contains("ec-unified-nav");
        body.classList.add("ec-unified-nav");
        body.classList.toggle("ec-viewport-rtl",ar);
        body.classList.toggle("ec-viewport-compact",compact);
        html?.classList.add("ec-viewport-lock");
        if(first) {
            const scroller=document.scrollingElement || html;
            if(scroller){scroller.scrollLeft=0;scroller.scrollTop=0;}
            body.scrollLeft=0;body.scrollTop=0;
            if(main) main.scrollLeft=0;
        }
    }
    function clear() {
        document.documentElement?.classList.remove("ec-viewport-lock");
        document.body?.classList.remove(...viewportClasses);
        if(!mounted && !shell) return;
        mounted?.remove();
        shell?.classList.remove("ec-native-shell","ec-native-mode","ec-sidebar-compact","ec-menu-rtl","ec-menu-ltr","ec-legacy-shell");
        if(sidebar) sidebar.inert=Boolean(shell?.classList.contains("sidebar-hidden"));
        mounted=shell=sidebar=null;signature="";latestState=null;
        nativeMode=false;query="";
    }
    function nativeShell() {
        const root=window.frappe?.app?.sidebar?.wrapper?.[0] || document.querySelector?.("body > .body-sidebar-container");
        if(!root || root.parentNode!==document.body || !root.classList.contains("body-sidebar-container")) return null;
        const body=root.querySelector(".body-sidebar");
        const top=body?.querySelector(".body-sidebar-top");
        const main=document.querySelector?.("body > .main-section");
        // Fail open on an unfamiliar Frappe release; native navigation is still intact.
        return body && body.parentNode === root && top && main
            ? {root,body,top,main,legacy:Boolean(root.querySelector(".body-sidebar-placeholder"))} : null;
    }
    function sync(page,state,standard) {
        if(!standard || !state?.data || (window.matchMedia && !window.matchMedia("(min-width: 768px)").matches)) {clear();return;}
        const native=nativeShell(), list=items(state.data,window.ERPClickLauncher?.catalog||[]);
        if(!native || !list.length || native.root.getAttribute?.("data-mode") === "edit" ||
            window.frappe?.app?.sidebar?.edit_mode ||
            (typeof window.frappe?.app?.sidebar?.page_allows_sidebar === "function" &&
                !window.frappe.app.sidebar.page_allows_sidebar())) {clear();return;}
        const ar=String(state.language||"").toLowerCase().startsWith("ar");
        const matched=selected(list,state.data,state.route,state.preferred);
        // On an unmapped deep link follow the native module when identifiable,
        // otherwise show original Frappe links in this same sidebar.
        const nativeModule=norm(window.frappe?.app?.sidebar?.current_module || window.frappe?.app?.sidebar?.sidebar_title);
        const nativeMatch=nativeModule && list.find(x=>norm(x.originalRoute?.[1])===nativeModule ||
            norm(x.en)===nativeModule);
        const active=matched || nativeMatch?.id || "";
        const current=list.find(x=>x.id===active);
        const links=linksFor(state.data,current);
        const exact=links.find(l=>same(state.route,l.route));
        const activeLink=exact||links.find(l=>matches(state.route,l.route));
        const key=JSON.stringify([ar,active,Boolean(matched),list,links,activeLink?.route,exact?.route]);
        latestState=state;
        if(mounted?.parentNode===native.body && shell===native.root && signature===key){
            // Frappe may reapply its collapsed state on a route change.
            sidebar.inert=false;
            shell.classList.add("ec-native-shell",ar?"ec-menu-rtl":"ec-menu-ltr");
            shell.classList.toggle("ec-legacy-shell",native.legacy);
            lockViewport(ar,native.main);
            return;
        }
        const previous=activeModule;
        const lastQuery=query;
        const scroll=mounted?.querySelector(".ec-nav-links")?.scrollTop||0;
        clear();
        latestState=state;
        activeModule=active;
        if(previous!==active)manualNativeModule=null;
        nativeMode=!matched || links.length===0 || manualNativeModule===active;
        query=previous===active?lastQuery:"";
        const nav=el("nav","ec-unified-menu");
        nav.dir=ar?"rtl":"ltr";
        nav.setAttribute("aria-label",tr(ar,"التنقل في النظام","System navigation"));
        const brand=el("div","ec-nav-brand");
        const logo=el("img","ec-nav-logo");logo.src=LOGO;logo.alt="";
        const brandText=el("strong","ec-nav-brand-name","ERPClick");
        const collapse=button("ec-nav-collapse","",()=>{
            compact=!compact;applyMode();
        });
        collapse.append(icon(ar?"ChevronRight":"ChevronLeft"));
        brand.append(logo,brandText,collapse);
        const home=button("ec-nav-home","",()=>latestState?.goHome());
        home.append(icon("LayoutDashboard"),el("span","ec-nav-home-label",tr(ar,"التطبيقات","Applications")));
        home.title=tr(ar,"العودة للتطبيقات","Back to applications");
        const controls=el("div","ec-nav-controls");
        const label=el("label","ec-nav-label",tr(ar,"الوحدة الحالية","Current module"));label.htmlFor="ec-module-select";
        const select=el("select","ec-nav-select");select.id="ec-module-select";
        select.setAttribute("aria-label",tr(ar,"اختيار الوحدة","Select module"));
        if(!active){const o=el("option","",tr(ar,"اختر الوحدة","Select a module"));o.value="";select.append(o);}
        for(const item of list){
            const o=el("option","",tr(ar,item.ar||item.en,item.en||item.ar));o.value=item.id;select.append(o);
        }
        select.value=active;
        select.addEventListener("change",()=>{
            const next=list.find(x=>x.id===select.value);
            if(next){manualNativeModule=null;nativeMode=false;query="";applyMode();latestState?.navigate(next.route,next.id);}
        });
        controls.append(label,select);
        const searchWrap=el("div","ec-nav-search");
        searchWrap.append(icon("Search"));
        const search=el("input","ec-nav-search-input");search.type="search";
        search.placeholder=tr(ar,"بحث في الوحدة...","Search this module...");
        search.setAttribute("aria-label",search.placeholder);search.value=query;searchWrap.append(search);
        controls.append(searchWrap);
        const groups=el("div","ec-nav-links");
        const grouped=new Map(Object.keys(groupLabels).map(k=>[k,[]]));
        for(const link of links)grouped.get(category(link)).push(link);
        const memory=openGroups.get(active)||new Set(["overview","transactions"]);
        if(activeLink)memory.add(category(activeLink));
        openGroups.set(active,memory);
        const groupNodes=[];
        for(const [name,rows] of grouped){
            if(!rows.length)continue;
            const group=el("section","ec-nav-group");
            const toggle=button("ec-nav-group-toggle","",()=>{
                if(memory.has(name))memory.delete(name);else memory.add(name);
                filter();
            });
            const title=el("span","",tr(ar,...groupLabels[name]));toggle.append(title,el("span","ec-nav-chevron","⌄"));
            const content=el("div","ec-nav-group-content"), nodes=[];
            for(const link of rows){
                const label=tr(ar,link.ar||link.en,link.en||link.ar)||link.route[1]||link.route[0];
                const b=button("ec-nav-link","",()=>latestState?.navigate(link.route,active));
                b.append(icon(link.icon),el("span","ec-nav-link-label",label));b.title=label;
                if(link===activeLink){b.classList.add("is-active");b.setAttribute("aria-current",exact?"page":"location");}
                content.append(b);
                nodes.push({b,text:norm([link.ar,link.en,...link.route].filter(Boolean).join(" "))});
            }
            group.append(toggle,content);groups.append(group);groupNodes.push({name,group,toggle,content,nodes});
        }
        const empty=el("p","ec-nav-empty",tr(ar,"لا توجد نتائج مطابقة","No matching links"));groups.append(empty);
        const more=button("ec-nav-more","",()=>{
            nativeMode=!nativeMode;manualNativeModule=nativeMode?active:null;applyMode();
        });
        function filter(){
            const term=norm(query);let count=0;
            for(const {name,group,toggle,content,nodes} of groupNodes){
                let total=0;
                for(const {b,text} of nodes){b.hidden=!!term&&!text.includes(term);if(!b.hidden)total++;}
                group.hidden=total===0;count+=total;
                const expanded=!!term||memory.has(name);
                content.hidden=!expanded;toggle.setAttribute("aria-expanded",String(expanded));
            }
            empty.hidden=count>0;
        }
        function applyMode(){
            native.root.classList.toggle("ec-native-mode",nativeMode);
            native.root.classList.toggle("ec-sidebar-compact",compact);
            document.body.classList.toggle("ec-viewport-compact",compact);
            searchWrap.hidden=nativeMode;
            groups.hidden=nativeMode;
            more.textContent=nativeMode?tr(ar,"العودة إلى قائمة الوحدة","Back to module menu"):tr(ar,"المزيد من روابط النظام","More system links");
            more.setAttribute("aria-expanded",String(nativeMode));
            collapse.title=compact?tr(ar,"توسيع القائمة","Expand menu"):tr(ar,"طي القائمة","Collapse menu");
            collapse.setAttribute("aria-label",collapse.title);collapse.setAttribute("aria-expanded",String(!compact));
        }
        search.addEventListener("input",()=>{query=search.value;filter();});
        nav.append(brand,home,controls,groups,more);
        // Only hide native dock after all DOM construction and a successful mount.
        native.body.prepend(nav);
        mounted=nav;shell=native.root;sidebar=native.body;signature=key;
        sidebar.inert=false;
        shell.classList.add("ec-native-shell",ar?"ec-menu-rtl":"ec-menu-ltr");
        shell.classList.toggle("ec-legacy-shell",native.legacy);
        filter();applyMode();
        lockViewport(ar,native.main);
        if(previous===active)groups.scrollTop=scroll;
    }
    window.ERPClickRail={sync,clear,items,selected,linksFor,category};
})();
