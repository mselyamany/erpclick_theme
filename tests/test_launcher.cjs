/* Minimal DOM doubles exercise the actual UI's behavior without a browser.
 * Browser rendering and Frappe integration require separate tests.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class Element {
    constructor(tag) {
        this.tagName = tag;
        this.children = [];
        this.attrs = {};
        this.dataset = {};
        this.events = {};
        this.style = {setProperty() {}};
        this.hidden = false;
        this.disabled = false;
        this.className = "";
        this.value = "";
        this.textContent = "";
        this.classList = {
            add: (s) => { this.className = [...new Set(this.className.split(/\s+/).concat(s))].join(" "); },
            remove: (s) => { this.className = this.className.split(/\s+/).filter(x => x !== s).join(" "); },
            contains: (s) => this.className.split(/\s+/).includes(s),
        };
    }
    append(...items) { items.forEach(x => this.appendChild(x)); }
    appendChild(x) { this.children.push(x); x.parent = this; return x; }
    replaceChildren(...items) { this.children = []; this.textContent = ""; this.append(...items); }
    setAttribute(key, value) { this.attrs[key] = String(value); }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    matches(sel) {
        if (sel.startsWith(".")) return this.classList.contains(sel.slice(1));
        if (sel === "button:not(:disabled)") return this.tagName === "button" && !this.disabled;
        return this.tagName === sel;
    }
    closest(sel) { return this.matches(sel) ? this : this.parent?.closest(sel) || null; }
    querySelectorAll(sel) {
        return this.children.flatMap(c => [...(c.matches(sel) ? [c] : []), ...c.querySelectorAll(sel)]);
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    fire(type, evt={}) {
        for (const fn of this.events[type] || []) fn({target: this, preventDefault(){}, ...evt});
    }
    click() { if (!this.disabled) this.fire("click"); }
    focus() { this.focused = true; }
    select() {}
}
const doc = new Element("document");
doc.body = new Element("body");
doc.documentElement = new Element("html");
doc.documentElement.append(doc.body);
doc.append(doc.documentElement);
doc.createElement = tag => new Element(tag);
doc.createElementNS = (_,tag) => new Element(tag);
doc.fullscreenEnabled = false;
doc.readyState = "complete";
const prefs = new Map();
const context = vm.createContext({
    window: {}, document: doc, console,
    localStorage: {getItem:k=>prefs.get(k), setItem:(k,v)=>prefs.set(k,v)},
    setTimeout, Promise,
});
const base = path.join(__dirname,"../erpclick_theme/public/js");
for (const f of ["icons.js","launcher.js"]) vm.runInContext(fs.readFileSync(path.join(base,f),"utf8"),context);
const normalize = x => JSON.parse(JSON.stringify(x));
const ui = context.window.ERPClickLauncher;
const routes = Object.fromEntries(ui.catalog.map(c=>[c.id,["Preview",c.id]]));
const calls=[];
const host=new Element("div");
doc.body.append(host);
let data={routes, full_name:"Administrator",user:"Administrator", show_unavailable:true,native_route:["desktop"]};
const launcher=ui.mount(host,{fetchData:async()=>data,navigate:r=>calls.push(normalize(r)),logout:()=>calls.push(["logout"]),openSearch:()=>{calls.push(["native-search"]);return true;}});
const root=launcher.root;
const count=()=>root.querySelectorAll(".ec-tile").length;
const button=(label)=>root.querySelectorAll("button").find(b=>b.attrs["aria-label"]===label);
const tile=id=>root.querySelectorAll(".ec-tile").find(b=>b.dataset.tile===id);
const wait=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
    launcher.show();
    await wait();
    assert.equal(count(),19);
    assert.equal(root.dir,"rtl");
    assert.equal(root.hidden,false);
    tile("accounting").click();
    assert.deepEqual(calls.pop(),["Preview","accounting"]);
    const search=root.querySelector(".ec-search");
    assert.equal(search.tagName,"button");
    search.click();
    assert.deepEqual(calls.pop(),["native-search"]);
    assert.equal(count(),19); // does not filter, remove or navigate any module
    assert.equal(root.querySelector(".ec-search-input").tagName,"span");
    assert.equal(root.querySelector(".ec-clear-search"),null);
    button("English").click();
    assert.equal(root.dir,"ltr");
    assert.equal(tile("accounting").querySelector(".ec-tile-label").textContent,"Accounting");
    button("Dark mode").click();
    assert.equal(root.dataset.theme,"dark");
    button("Light mode").click();
    assert.equal(root.dataset.theme,"light");
    root.querySelector(".ec-profile").click();
    assert.equal(root.querySelector(".ec-profile-menu").hidden,false);
    root.querySelectorAll(".ec-menu-item").at(-1).click();
    assert.deepEqual(calls.pop(),["logout"]);
    button("العربية").click();
    assert.equal(root.dir,"rtl");
    data={...data,routes:{dashboard:["Workspaces","Home"]}, show_unavailable:false};
    await launcher.refresh();
    assert.equal(count(),1);
    assert.equal(tile("dashboard").disabled,false);
    data={...data,extra_modules:[{id:"workspace:Quality",title:"Quality",title_ar:"الجودة",route:["Workspaces","Quality"]}]};
    await launcher.refresh();
    assert.equal(count(),2);
    tile("workspace:Quality").click();
    assert.deepEqual(calls.pop(),["Workspaces","Quality"]);
    const child = {id:"workspace:Recruitment",title:"Recruitment",title_ar:"التوظيف",route:["Workspaces","Recruitment"],icon:"UserRoundSearch"};
    data={...data,routes:{...data.routes,hr:["List","Employee","List"]},module_children:{hr:[child]}};
    await launcher.refresh();
    assert.equal(count(),3);
    assert.equal(tile("workspace:Recruitment"),undefined);
    tile("hr").click();
    assert.equal(count(),2);
    assert.equal(tile("workspace:Recruitment").querySelector(".ec-tile-label").textContent,"التوظيف");
    tile("overview:hr").click();
    assert.deepEqual(calls.pop(),["List","Employee","List"]);
    tile("workspace:Recruitment").click();
    assert.deepEqual(calls.pop(),["Workspaces","Recruitment"]);
    root.querySelector(".ec-group-back").click();
    search.click();
    assert.deepEqual(calls.pop(),["native-search"]);
    assert.equal(count(),3);
    assert.equal(tile("workspace:Recruitment"),undefined);
    data={...data,routes:{dashboard:["Workspaces","Home"]},extra_modules:[],show_unavailable:true};
    await launcher.refresh();
    tile("hr").click();
    assert.equal(count(),1); // permission for child without main route
    assert.equal(tile("workspace:Recruitment").disabled,false);
    root.querySelector(".ec-group-back").click();
    data={...data,module_children:{},extra_modules:[],show_unavailable:true};
    await launcher.refresh();
    assert.equal(count(),1);
    assert.equal(tile("zatca"),undefined);
    launcher.hide();
    assert.equal(root.hidden,true);
    assert.equal(doc.body.classList.contains("erpclick-launcher-active"),false);

    // The real Desk language overrides stale browser preference.
    let changed;
    prefs.set("langtest:lang","ar");
    const languageHost=new Element("div");
    const langLauncher=ui.mount(languageHost,{storageKey:"langtest",initialLanguage:"en",
        fetchData:async()=>data,navigate:()=>{},changeLanguage:async lang=>{changed=lang;}});
    langLauncher.show();await wait();
    assert.equal(langLauncher.root.dir,"ltr");
    langLauncher.root.querySelector(".ec-language").click();await wait();
    assert.equal(changed,"ar");
    assert.equal(langLauncher.root.dir,"rtl");
    langLauncher.hide();

    // A module center opens native work list, rather than a second launcher.
    let opened;
    const moduleHost=new Element("div");
    const moduleData={...data,routes:{sales:["Workspaces","Selling"]},
        module_children:{sales:[{id:"workspace:Sales Setup",title:"Sales Setup",title_ar:"إعدادات المبيعات",route:["Workspaces","Sales Setup"]}]},
        module_panels:{sales:{entry_route:["List","Sales Invoice","List"]}}};
    const moduleLauncher=ui.mount(moduleHost,{fetchData:async()=>moduleData,navigate:()=>{},openModule:(id,route)=>{opened=[id,normalize(route)]}});
    moduleLauncher.show();await wait();
    moduleLauncher.root.querySelectorAll(".ec-tile").find(x=>x.dataset.tile==="sales").click();
    assert.deepEqual(opened,["sales",["List","Sales Invoice","List"]]);
    moduleLauncher.hide();

    // The updated bridge mounts the launcher on native routes, not a second app.
    let route=["desktop"], callback;
    const navigation=[];
    const erp={app_name:"erpnext",app_title:"ERPNext",app_route:"/desk/home",dock:[{module:"Accounting"}]};
    const other={app_name:"zatca_erpclick",app_title:"Zatca ERPClick"};
    const duplicate={app_name:"erpclick_theme",app_title:"ERPClick"};
    let changedNative, reloaded=0;
    context.window.location={reload:()=>reloaded++};
    const frappe={
        boot:{lang:"ar",erpclick_theme:{replace_desktop:true},app_data:[erp,duplicate,other],
            apps_data:{apps:[{name:"erpnext",title:"ERPNext",route:"/desk/home"},{name:"erpclick_theme",title:"ERPClick"}]}},
        app:{sidebar:{app_landing_route:app=>app.app_route||"/other"}},
        utils:{get_apps_screen_apps:()=>[erp,duplicate,other]},
        session:{user:"Administrator"},call:async request=>{
            if (typeof request==="object") {
                assert.equal(request.method,"erpclick_theme.api.set_language");
                assert.equal(request.type,"POST");
                changedNative=request.args.language;
                return {message:{language:changedNative}};
            }
            return {message:data};
        },
        get_route:()=>route,
        router:{on:(event,fn)=>{assert.equal(event,"change");callback=fn}},
        set_route:(next)=>{navigation.push(normalize(next));route=Array.isArray(next)?next:[next];callback?.();},
    };
    context.frappe=frappe;
    context.window.frappe=frappe;
    vm.runInContext(fs.readFileSync(path.join(base,"desk_entry.js"),"utf8"),context);
    await wait();
    const liveRoot=doc.querySelector(".erpclick-native-theme-host").querySelector(".erpclick-root");
    assert.equal(liveRoot.hidden,false);
    assert.equal(liveRoot.dir,"rtl");
    let modernOpens=0, oldClicks=0, globalOpens=0;
    frappe.app.awesome_bar={open:()=>modernOpens++,is_open:()=>false};
    liveRoot.querySelector(".ec-search").click();
    assert.equal(modernOpens,1);
    delete frappe.app.awesome_bar;
    const nativeQuery=doc.querySelector.bind(doc);
    doc.querySelector=(selector)=>selector==="#navbar-modal-search"?{click:()=>oldClicks++}:nativeQuery(selector);
    liveRoot.querySelector(".ec-search").click();
    assert.equal(oldClicks,1);
    doc.querySelector=nativeQuery;
    frappe.searchdialog={search:{open_global_search_dialog:()=>globalOpens++}};
    liveRoot.querySelector(".ec-search").click();
    assert.equal(globalOpens,1);
    delete frappe.searchdialog;
    assert.equal(context.window.ERPClickDesk.openSystemSearch(),false);
    assert.equal(liveRoot.hidden,false);

    liveRoot.querySelector(".ec-language").click();await wait();
    assert.equal(changedNative,"en");
    assert.equal(reloaded,1);
    assert.deepEqual(navigation,[]); // No new separate page route!
    assert.equal(frappe.boot.app_data.length,2);
    assert.equal(frappe.boot.app_data[0].app_name,"erpnext");
    assert.equal(frappe.boot.app_data[0].app_title,"ERPClick");
    assert.equal(frappe.boot.app_data[1].app_title,"Zatca ERPClick");
    assert.equal(frappe.boot.apps_data.apps.length,1);
    assert.equal(frappe.boot.apps_data.apps[0].title,"ERPClick");
    assert.equal(frappe.app.sidebar.app_landing_route(erp),"/desk/desktop");
    assert.equal(frappe.app.sidebar.app_landing_route(other),"/other");
    assert.equal(frappe.utils.get_apps_screen_apps().length,2);
    const savedIcons=[
        {icon_type:"App", app:"erpnext",label:"ERPNext",link:"/desk/home"},
        {icon_type:"App", app:"erpclick_theme",label:"ERPClick",link:"/app/erpclick"},
        {icon_type:"Link",label:"Accounting",parent_icon:"ERPNext"},
        {icon_type:"App",app:"zatca_erpclick",label:"Zatca ERPClick"},
    ];
    const brandedIcons=context.window.ERPClickDesk.brandIconRows(savedIcons);
    assert.equal(brandedIcons.length,3);
    assert.equal(brandedIcons[0].label,"ERPClick");
    assert.equal(brandedIcons[2].label,"Zatca ERPClick");
    assert.equal(savedIcons.length,4);
    context.window.ERPClickDesk.ensureDesktop();
    assert.equal(liveRoot.hidden,false);
    assert.equal(liveRoot.querySelectorAll(".ec-menu-item").some(b=>b.textContent==="All installed apps"),false);
    // Cached boot without the original custom flag must still mount.
    delete frappe.boot.erpclick_theme;
    context.window.ERPClickDesk.ensureDesktop();
    assert.equal(liveRoot.hidden,false);
    frappe.boot.erpclick_theme={replace_desktop:true};
    let pageLoad=0, pageShow=0;
    frappe.pages={desktop:{on_page_load:()=>pageLoad++,on_page_show:()=>pageShow++}};
    vm.runInContext(fs.readFileSync(path.join(base,"native_desktop.js"),"utf8"),context);
    frappe.pages.desktop.on_page_load();
    frappe.pages.desktop.on_page_show();
    assert.equal(pageLoad,1);
    assert.equal(pageShow,1);
    assert.equal(liveRoot.hidden,false);
    route=["List","Sales Invoice","List"];callback();
    assert.equal(liveRoot.hidden,true);
    route=["Workspaces","Home"];callback();
    assert.equal(liveRoot.hidden,false);
    context.window.ERPClickDesk.navigate(["Workspaces","Home"]);
    assert.equal(liveRoot.hidden,true); // Opening real dashboard Home is allowed.
    route=["desktop"];callback();
    assert.equal(liveRoot.hidden,false);
    route=["Form","Sales Invoice","SINV-1"];callback();
    assert.equal(liveRoot.hidden,true);
    frappe.boot.erpclick_theme.replace_desktop=false;
    route=["desktop"];callback();
    assert.equal(liveRoot.hidden,true);
    assert.equal(frappe.app.sidebar.app_landing_route(erp),"/desk/home");
    console.log("Passed UI behavior: native desktop/page hook, missing cached flag, Home, single ERP identity, dynamic workspaces, search, language, theme, logout, and permissions.");

    // Native login handlers: only the successful System User destination changes.
    const loginCalls=[];
    const loginDoc=new Element("document");
    loginDoc.body=new Element("body");
    loginDoc.readyState="complete";
    const loginWindow={login:{login_handlers:{200:data=>loginCalls.push(normalize(data))}},addEventListener(){}};
    const loginLocation={pathname:"/login",search:""};
    const loginContext=vm.createContext({window:loginWindow,document:loginDoc,location:loginLocation,URLSearchParams});
    vm.runInContext(fs.readFileSync(path.join(base,"erpclick_login.v1.12.1.js"),"utf8"),loginContext);
    const success=loginWindow.login.login_handlers[200];
    success({message:"Logged In",home_page:"/desk/home"});
    assert.deepEqual(loginCalls.pop(),{message:"Logged In",home_page:"/desk/desktop"});
    success({message:"No App",home_page:"/portal"});
    assert.deepEqual(loginCalls.pop(),{message:"No App",home_page:"/portal"});
    success({verification:{method:"Email"},message:"Verification"});
    assert.deepEqual(loginCalls.pop(),{verification:{method:"Email"},message:"Verification"});
    loginLocation.search="?redirect-to=%2Fdesk%2Fsales-invoice";
    success({message:"Logged In",home_page:"/desk/home"});
    assert.deepEqual(loginCalls.pop(),{message:"Logged In",home_page:"/desk/home"});
    console.log("Passed login destination: normal System User goes to modules; OTP, Website User, explicit redirect unchanged.");
})().catch(e=>{console.error(e);process.exitCode=1;});
