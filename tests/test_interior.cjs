/* Isolated native Desk header tests. No Frappe server or browser required. */
const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm"), assert=require("node:assert/strict");
class El {
 constructor(tag){this.tag=tag;this.className="";this.children=[];this.attrs={};this.events={};this.classList={
  contains:x=>this.className.split(" ").includes(x),
  add:x=>{if(!this.classList.contains(x))this.className=(this.className+" "+x).trim()},
  remove:(...xs)=>{this.className=this.className.split(" ").filter(x=>!xs.includes(x)).join(" ")},
  toggle:(x,on)=>{if(on)this.classList.add(x);else this.classList.remove(x)}
 };}
 append(...xs){xs.forEach(x=>{x.parent=this;this.children.push(x)})}
 prepend(x){x.parent=this;this.children.unshift(x)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 querySelectorAll(s){return this.children.flatMap(c=>[...(c.matches(s)?[c]:[]),...c.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 matches(s){return s.startsWith(".")?this.classList.contains(s.slice(1)):this.tag===s}
 setAttribute(k,v){this.attrs[k]=String(v)}
 addEventListener(k,v){this.events[k]=v}
 click(props={}){let prevented=false;this.events.click?.({button:0,preventDefault:()=>{prevented=true},...props});return prevented}
}
function create(tag,cl,text){const e=new El(tag);e.className=cl||"";e.textContent=text||"";return e}
const page=create("div","page-container");page.id="page-Workspaces";
const head=create("div","page-head");
const title=create("div","title-area");
const native=create("nav","navbar-breadcrumbs","المحاسبة");
const action=create("button","primary-action","Save");
title.append(native);head.append(title,action);page.append(head);
const form=create("div","page-container"), formHead=create("div","page-head"), formTitle=create("div","page-title","Invoice");
formHead.append(formTitle);form.append(formHead);
const frames=[];
let lastObserver;
class Observer {constructor(callback){this.callback=callback;lastObserver=this}observe(target){this.target=target}disconnect(){this.target=null}}
const frappe={container:{page}};
const context=vm.createContext({window:{frappe},document:{createElement:tag=>create(tag)},requestAnimationFrame:fn=>frames.push(fn),MutationObserver:Observer});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../erpclick_theme/public/js/interior.js"),"utf8"),context);
const interior=context.window.ERPClickInterior;
let wentHome=0;
const sync=(options={})=>{interior.sync({enabled:true,launcherVisible:false,route:["Workspaces","Accounting"],language:"ar",goHome:()=>wentHome++,...options});while(frames.length)frames.shift()()};
sync();
assert.equal(page.classList.contains("ec-workspace-page"),true);
assert.equal(title.children[1],native);
assert.equal(head.children[1],action);
assert.equal(title.querySelector(".ec-home-label").textContent,"التطبيقات");
const link=title.querySelector(".ec-home-link");
assert.equal(link.href,"/desk/desktop");
assert.equal(link.click({ctrlKey:true}),false);
assert.equal(wentHome,0);
assert.equal(link.click(),true);
assert.equal(wentHome,1);
sync();
assert.equal(title.querySelectorAll(".ec-home-crumb").length,1);
title.querySelector(".ec-home-crumb").remove();
lastObserver.callback();
while(frames.length)frames.shift()();
assert.equal(title.querySelectorAll(".ec-home-crumb").length,1);
frappe.container.page=form;
sync({route:["Form","Sales Invoice","SINV-1"],language:"en"});
assert.equal(page.querySelector(".ec-home-crumb"),null);
assert.equal(form.classList.contains("ec-workspace-page"),false);
assert.equal(form.querySelector(".ec-home-label").textContent,"Applications");
sync({launcherVisible:true});
assert.equal(form.querySelector(".ec-home-crumb"),null);
assert.equal(form.classList.contains("ec-interior-page"),false);
sync({route:["Form","Sales Invoice","SINV-1"],language:"en"});
sync({enabled:false});
assert.equal(form.querySelector(".ec-home-crumb"),null);
console.log("Passed interior DOM: original native title/action preservation, Arabic/English, home link, modifier click, deduplication, header rerender, page switch, launcher visibility and disable.");
