/* Exercise the real native-print adapter with a minimal DOM. No print or
 * document operation is simulated by the theme, and no server is needed. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
class El {
    constructor(tag,cl="") {this.nodeType=1;this.tag=tag;this.className=cl;this.children=[];this.parentElement=null;this.attrs={};this.event={};this._text="";this.hidden=false;this.classList={contains:c=>this.className.split(/\s+/).includes(c)}}
    append(...nodes){for(const n of nodes){n.remove();n.parentElement=this;this.children.push(n)}}
    appendChild(n){this.append(n);return n}
    insertBefore(n,b){n.remove();n.parentElement=this;this.children.splice(this.children.indexOf(b),0,n)}
    remove(){if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null}}
    contains(x){return this===x||this.children.some(c=>c.contains(x))}
    matches(q){return q.split(",").some(s=>s==="[hidden]"?this.hidden:s.startsWith(".")?this.classList.contains(s.slice(1)):s===this.tag)}
    closest(q){for(let p=this;p;p=p.parentElement)if(p.matches(q))return p;return null}
    querySelectorAll(q){if(q==="svg use")return this.querySelectorAll("use").filter(x=>x.closest("svg"));return this.children.flatMap(c=>[...(c.matches(q)?[c]:[]),...c.querySelectorAll(q)])}
    querySelector(q){return this.querySelectorAll(q)[0]||null}
    getClientRects(){return this.closest(".hide,.hidden,[hidden]")?[]:[{}]}
    setAttribute(k,v){this.attrs[k]=String(v)}
    getAttribute(k){return this.attrs[k]??null}
    addEventListener(k,v){this.event[k]=v}
    click(){this.event.click?.()}
    get textContent(){return this._text+this.children.map(c=>c.textContent).join("")}
    set textContent(t){this._text=String(t);this.children=[]}
}
const mk=(t,c)=>new El(t,c);
const page=mk("div","page-container"),head=mk("div","page-head"),toolbar=mk("div","standard-actions"),group=mk("div","primary-action-group"),save=mk("button","primary-action"),layout=mk("div","form-layout"),bottom=mk("div","form-sidebar"),oldPrint=mk("button","legacy-print");
let saved=0,printed=[],nativeBottomCalls=0,allowed=true,route=["Form","Sales Invoice","SINV-001"];
save.addEventListener("click",()=>saved++);
oldPrint.addEventListener("click",()=>nativeBottomCalls++);
oldPrint.setAttribute("title","Print");
group.append(save);toolbar.append(group);head.append(toolbar);bottom.append(oldPrint);page.append(head,layout,bottom);
const frm={doctype:"Sales Invoice",docname:"SINV-001",doc:{name:"SINV-001",docstatus:1},meta:{issingle:0},layout:{wrapper:[layout]},is_new(){return !!this.doc.__islocal},print_doc(){printed.push(this.doc.name)}};
const w={cur_frm:frm,frappe:{container:{page},get_route:()=>route,model:{can_print_doc:f=>allowed&&f.doc.docstatus!==2&&!f.meta.issingle}}};
const ctx=vm.createContext({window:w,document:{createElement:t=>mk(t),createElementNS:(_,t)=>mk(t)}});
const root=path.join(__dirname,"../erpclick_theme/public/js");
vm.runInContext(fs.readFileSync(path.join(root,"icons.js"),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(root,"print_toolbar.js"),"utf8"),ctx);
const api=w.ERPClickPrintToolbar;
const sync=(language="ar",opts={})=>api.sync(page,{enabled:true,route,language,...opts},"ec-view-form");
const shortcut=()=>toolbar.querySelector(".ec-print-toolbar-btn");
sync();const b=shortcut();assert.ok(b);
assert.equal(b.textContent,"طباعة");assert.equal(b.getAttribute("aria-label"),"طباعة");
assert.equal(toolbar.children[0],b);assert.equal(toolbar.children[1],group);assert.equal(group.children[0],save);assert.ok(bottom.contains(oldPrint));
assert.ok(b.querySelector("svg").children.length>0);
b.click();assert.deepEqual(printed,["SINV-001"]);save.click();assert.equal(saved,1);
oldPrint.click();assert.equal(nativeBottomCalls,1);
sync();sync();assert.equal(shortcut(),b);assert.equal(toolbar.querySelectorAll(".ec-print-toolbar-btn").length,1);
// Permission is checked again at click, even before the next paint.
allowed=false;b.click();assert.equal(printed.length,1);sync();assert.equal(shortcut(),null);
allowed=true;sync("en");assert.equal(shortcut().textContent,"Print");
const en=shortcut();frm.doc.docstatus=2;en.click();assert.equal(printed.length,1);sync("en");assert.equal(shortcut(),null);
frm.doc.docstatus=0;frm.doc.__islocal=1;sync();assert.equal(shortcut(),null);
delete frm.doc.__islocal;frm.doc.docstatus=1;sync();
const stale=shortcut();route=["Form","Sales Invoice","SINV-002"];stale.click();assert.equal(printed.length,1);sync();assert.equal(shortcut(),null);
frm.docname="SINV-002";frm.doc.name="SINV-002";sync();shortcut().click();assert.equal(printed[1],"SINV-002");
// Already-visible native header print button: no duplicate.
const topPrint=mk("button","native-print");topPrint.setAttribute("title","Print");toolbar.append(topPrint);sync();assert.equal(shortcut(),null);assert.ok(toolbar.contains(topPrint));
topPrint.hidden=true;sync();assert.ok(shortcut());topPrint.remove();
// Same behavior on ordinary purchase/POS invoice forms only.
for(const doctype of ["Purchase Invoice","POS Invoice","Customer"]){
    frm.doctype=doctype;route=["Form",doctype,"SINV-002"];sync();
    assert.equal(!!shortcut(),doctype!=="Customer");
}
frm.doctype="Sales Invoice";route=["Form","Sales Invoice","SINV-002"];sync();
const previous=shortcut();w.frappe.container.page=mk("div","page-container");previous.click();assert.equal(printed.length,2);w.frappe.container.page=page;
sync("ar",{launcherVisible:true});assert.equal(shortcut(),null);
sync();api.clear();assert.equal(shortcut(),null);assert.ok(bottom.contains(oldPrint));
console.log("Passed top print: native permission/settings gate, existing actions and print formats untouched, Arabic/English, active-record guard, no duplicate toolbar action, unsaved/disabled state, invoice scope and cleanup.");
