/* DOM fixture modeled on Frappe v16 Sidebar + Dock. No server mutations. */
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
class El {
 constructor(tag,cl=""){this.tag=tag;this.className=cl;this.children=[];this.attrs={};this.events={};this.hidden=false;this.inert=false;this.classList={
  contains:x=>this.className.split(" ").includes(x),
  add:(...xs)=>xs.forEach(x=>{if(!this.classList.contains(x))this.className=(this.className+" "+x).trim()}),
  remove:(...xs)=>{this.className=this.className.split(" ").filter(x=>!xs.includes(x)).join(" ")},
  toggle:(x,on)=>{if(on)this.classList.add(x);else this.classList.remove(x)}
 };}
 append(...xs){xs.forEach(x=>{x.parentNode=this;this.children.push(x)})}
 appendChild(x){this.append(x);return x}
 prepend(x){x.parentNode=this;this.children.unshift(x)}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null}
 querySelectorAll(s){return this.children.flatMap(c=>[...(c.matches(s)?[c]:[]),...c.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 matches(s){return s.startsWith(".")?this.classList.contains(s.slice(1)):this.tag===s}
 setAttribute(k,v){this.attrs[k]=String(v)}
 addEventListener(k,v){this.events[k]=v}
 click(){this.events.click?.({button:0,preventDefault(){}})}
}
const create=(tag,cl)=>new El(tag,cl);
const body=create("body"), dock=create("div","dock"), root=create("div","body-sidebar-container sidebar-hidden"), sidebar=create("div","body-sidebar");
const nativeHead=create("div","sidebar-header"), nativeTop=create("div","body-sidebar-top"), nativeItems=create("div","sidebar-items"), nativeBottom=create("div","body-sidebar-bottom");
const nativeLink=create("a","item-anchor");let nativeClicks=0;nativeLink.addEventListener("click",()=>nativeClicks++);
nativeItems.append(nativeLink);nativeTop.append(nativeItems);sidebar.append(nativeHead,nativeTop,nativeBottom);root.append(sidebar);sidebar.inert=true;
const main=create("main","main-section"),page=create("div","page-container"),head=create("div","page-head"),title=create("div","title-area");
const native=create("nav","navbar-breadcrumbs"),action=create("button","primary-action"),recordTools=create("div","form-sidebar");
title.append(native);head.append(title,action);page.append(head,recordTools);main.append(page);body.append(dock,root,main);
let saves=0;action.addEventListener("click",()=>saves++);
const frappe={container:{page},app:{sidebar:{wrapper:[root],current_module:"Selling"}}},frames=[];
let desktop=true;
const html=create("html"),document={body,documentElement:html,scrollingElement:html,createElement:t=>create(t),createElementNS:(_,t)=>create(t),querySelector:s=>s==="body > .main-section"?body.children.find(c=>c===main):null};
const context=vm.createContext({window:{frappe,matchMedia:()=>({matches:desktop})},document,requestAnimationFrame:fn=>frames.push(fn)});
const base=path.join(__dirname,"../erpclick_theme/public/js");
for(const file of ["icons.js","launcher.js","module_panel.js","module_rail.js","interior.js"])vm.runInContext(fs.readFileSync(path.join(base,file),"utf8"),context);
const {ERPClickRail:rail,ERPClickInterior:interior,ERPClickLauncher:launcher}=context.window;
const routes={accounting:["Workspaces","Accounting"],sales:["Workspaces","Selling"],stock:["Workspaces","Stock"]};
const saleRoute=["List","Sales Invoice","List"],customer=["List","Customer","List"],report=["query-report","Sales Register"];
const child={id:"workspace:Child",title:"Child",title_ar:"فرعي",route:["Workspaces","Child"]};
const mk=(route,ar,en)=>({route,ar,en,icon:"FileText"});
const panel={id:"sales",entry_route:saleRoute,links:[
 mk(routes.sales,"نظرة عامة","Overview"),mk(saleRoute,"فواتير المبيعات","Sales Invoices"),
 mk(["List","Sales Invoice"],"تكرار","Duplicate"),mk(customer,"العملاء","Customers"),mk(report,"سجل المبيعات","Sales Register"),
 mk(["List","Selling Settings"],"الإعدادات","Selling Settings")
]};
const stock={id:"stock",entry_route:["List","Item","List"],links:[mk(["List","Item","List"],"الأصناف","Items")]};
const data={routes,module_panels:{sales:panel,stock},extra_modules:[{id:"workspace:Custom",title:"Custom",title_ar:"مخصص",route:["Workspaces","Custom"]},{id:"bad",title:"Unknown",route:["Workspaces","Unknown"]}],module_children:{sales:[child]}};
const list=rail.items(data,launcher.catalog);
assert.equal(list.length,4);assert.equal(rail.selected(list,data,["Form","Sales Invoice","SINV-1"],null),"sales");
assert.equal(rail.selected(list,data,child.route,null),"sales");
assert.equal(rail.selected(list,data,["Form","Item","ITEM-1"],"sales"),"stock");
assert.equal(rail.selected(list,data,["List","Employee"],"sales"),"");
assert.equal(rail.linksFor(data,list.find(x=>x.id==="sales")).length,6); // duplicate destination removed
const calls=[];let home=0;const state={data,enabled:true,launcherVisible:false,route:saleRoute,language:"ar",goHome:()=>home++,navigate:(r,id)=>calls.push([r,id])};
const sync=(opts={})=>{interior.sync({...state,...opts});while(frames.length)frames.shift()()};
sync();
assert.equal(body.classList.contains("ec-unified-nav"),true);
assert.equal(root.classList.contains("ec-native-shell"),true);
assert.equal(root.classList.contains("ec-menu-rtl"),true);
assert.equal(html.classList.contains("ec-viewport-lock"),true);
assert.equal(body.classList.contains("ec-viewport-rtl"),true);
assert.equal(sidebar.inert,false);
const menu=body.querySelector(".ec-unified-menu");
assert.equal(menu.parentNode,sidebar);
assert.equal(page.querySelector(".ec-unified-menu"),null);
assert.equal(page.querySelector(".ec-module-panel"),null);
assert.equal(body.querySelectorAll(".ec-unified-menu").length,1);
assert.equal(menu.querySelector(".ec-nav-select").value,"sales");
assert.equal(menu.querySelector(".is-active").querySelector(".ec-nav-link-label").textContent,"فواتير المبيعات");
assert.equal(menu.querySelector(".is-active").attrs["aria-current"],"page");
// The old v16 trail already names the module, even with different translations.
const nativeModuleCrumb=create("li");nativeModuleCrumb.textContent="المبيعات والعملاء";
const nativeDocCrumb=create("li");nativeDocCrumb.textContent="فاتورة مبيعات";
native.append(nativeModuleCrumb,nativeDocCrumb);
sync();
assert.equal(title.querySelector(".ec-module-crumb"),null);
assert.equal(title.querySelectorAll(".ec-home-crumb").length,1);
assert.equal(native.children.length,2);
nativeModuleCrumb.remove();nativeDocCrumb.remove();
sync();
assert.equal(title.querySelector(".ec-module-crumb").textContent,"المبيعات");
// Legacy placeholder is preserved for native/mobile but detected by the scoped CSS.
const placeholder=create("div","body-sidebar-placeholder");root.prepend(placeholder);
sync();
assert.equal(root.classList.contains("ec-legacy-shell"),true);
assert.equal(placeholder.parentNode,root);
root.classList.remove("ec-native-shell");body.classList.remove("ec-unified-nav");
sync();
assert.equal(root.classList.contains("ec-native-shell"),true);
assert.equal(body.classList.contains("ec-unified-nav"),true);
assert.equal(body.querySelectorAll(".ec-unified-menu").length,1);
placeholder.remove();sync();
assert.equal(root.classList.contains("ec-legacy-shell"),false);

assert.equal(menu.querySelector(".ec-nav-home").click(),undefined);assert.equal(home,1);
const search=menu.querySelector(".ec-nav-search-input");
search.value="customers";search.events.input();
const links=menu.querySelectorAll(".ec-nav-link");
assert.equal(links.filter(x=>!x.hidden).length,1);
assert.equal(links.find(x=>!x.hidden).querySelector(".ec-nav-link-label").textContent,"العملاء");
search.value="";search.events.input();
menu.querySelector(".ec-nav-more").click();
assert.equal(root.classList.contains("ec-native-mode"),true);
assert.equal(menu.querySelector(".ec-nav-links").hidden,true);
assert.equal(nativeTop.parentNode,sidebar);nativeLink.click();assert.equal(nativeClicks,1);
menu.querySelector(".ec-nav-more").click();
assert.equal(root.classList.contains("ec-native-mode"),false);
assert.equal(menu.querySelector(".ec-nav-links").hidden,false);
menu.querySelector(".ec-nav-collapse").click();assert.equal(root.classList.contains("ec-sidebar-compact"),true);assert.equal(body.classList.contains("ec-viewport-compact"),true);
menu.querySelector(".ec-nav-collapse").click();assert.equal(root.classList.contains("ec-sidebar-compact"),false);assert.equal(body.classList.contains("ec-viewport-compact"),false);
sync();assert.equal(body.querySelector(".ec-unified-menu"),menu);
const formRoute=["Form","Sales Invoice","SINV-1"];
sync({route:formRoute});
assert.equal(page.classList.contains("ec-view-form"),true);
assert.equal(page.querySelector(".form-sidebar"),recordTools);
assert.equal(head.children[1],action);action.click();assert.equal(saves,1);
assert.equal(body.querySelector(".is-active").attrs["aria-current"],"location");
body.querySelector(".is-active").click();assert.deepEqual(calls.at(-1),[saleRoute,"sales"]);
const formMenu=body.querySelector(".ec-unified-menu");
sync({route:["Form","Sales Invoice","SINV-2"]});assert.equal(body.querySelector(".ec-unified-menu"),formMenu);
sync({route:["Form","Item","ITEM-1"],language:"en",preferred:"sales"});
assert.equal(root.classList.contains("ec-menu-ltr"),true);assert.equal(body.classList.contains("ec-viewport-rtl"),false);
assert.equal(body.querySelector(".ec-nav-select").value,"stock");
assert.equal(body.querySelector(".is-active").querySelector(".ec-nav-link-label").textContent,"Items");
sync({route:report});assert.equal(page.classList.contains("ec-view-report"),true);
sync({route:["Tree","Account"]});assert.equal(page.classList.contains("ec-view-list"),true);
sync({route:["List","Employee"]});assert.equal(root.classList.contains("ec-native-mode"),true);
sync({route:["point-of-sale"]});assert.equal(body.classList.contains("ec-unified-nav"),false);assert.equal(sidebar.inert,true);assert.equal(html.classList.contains("ec-viewport-lock"),false);
assert.equal(body.querySelector(".ec-unified-menu"),null);
sync();desktop=false;sync();assert.equal(body.classList.contains("ec-unified-nav"),false);
desktop=true;sync();sync({launcherVisible:true});assert.equal(body.querySelector(".ec-unified-menu"),null);
sync();sync({enabled:false});assert.equal(body.classList.contains("ec-unified-nav"),false);
root.remove();sync();assert.equal(body.classList.contains("ec-unified-nav"),false); // fail open
assert.equal(dock.parentNode,body);assert.equal(nativeTop.parentNode,sidebar);
console.log("Passed single native sidebar: permission-filtered modules, route deduplication, group search, original links toggle, collapse, AR/EN, forms/actions, report/tree, POS/mobile, idempotence and fail-open.");
