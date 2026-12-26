/* Native-control contract fixture. The invoice renderer is exercised without
 * a Frappe server; no business calculations or events are simulated by theme. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
class El {
 constructor(tag,cl=""){this.tag=tag;this.nodeType=1;this.className=cl;this.children=[];this.attrs={};this.events={};this.hidden=false;this.disabled=false;this._text="";this.parentElement=null;
 this.classList={contains:c=>this.className.split(/\s+/).includes(c),add:c=>{if(!this.classList.contains(c))this.className=(this.className+" "+c).trim()},remove:c=>{this.className=this.className.split(/\s+/).filter(x=>x!==c).join(" ")}};}
 append(...xs){for(const x of xs){x.remove();x.parentElement=this;this.children.push(x)}}
 appendChild(x){this.append(x);return x}
 prepend(x){x.remove();x.parentElement=this;this.children.unshift(x)}
 remove(){if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null}}
 get nextElementSibling(){return this.parentElement?.children[this.parentElement.children.indexOf(this)+1]||null}
 insertAdjacentElement(pos,x){assert.equal(pos,"afterend");const p=this.parentElement;x.remove();x.parentElement=p;p.children.splice(p.children.indexOf(this)+1,0,x)}
 contains(x){return x===this||this.children.some(c=>c.contains(x))}
 matches(q){return q.split(",").some(s=>s==="[hidden]"?this.hidden:s.startsWith(".")?this.classList.contains(s.slice(1)):s===this.tag)}
 closest(q){for(let p=this;p;p=p.parentElement)if(p.matches(q))return p;return null}
 querySelectorAll(q){return this.children.flatMap(c=>[...(c.matches(q)?[c]:[]),...c.querySelectorAll(q)])}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
 setAttribute(k,v){this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 getClientRects(){return this.closest(".hide,.hidden,[hidden]")?[]:[{}]}
 addEventListener(k,v){this.events[k]=v}
 click(){this.events.click?.()}
 scrollIntoView(){this.scrolled=true}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join("")}
 set textContent(t){this._text=String(t);this.children=[]}
}
const mk=(tag,cl)=>new El(tag,cl),page=mk("div","page-container"),layout=mk("div","form-layout"),details=mk("div","tab-pane");
page.append(layout);layout.append(details);
const sections={},fields={},nativeClicks=[];
const section=(n)=>{const s=mk("div","form-section");sections[n]={wrapper:[s]};details.append(s);return s};
const add=(s,n,type="Data",permlevel=0)=>{const w=mk("div","frappe-control");w.setAttribute("data-fieldtype",type);s.append(w);fields[n]={$wrapper:[w],df:{fieldname:n,fieldtype:type,permlevel},get_status:()=>"Write",get_precision:()=>2};return w};
const customer=section("customer_section"),customerNative=add(customer,"customer","Link");
add(customer,"company","Link");add(customer,"due_date","Date");
section("currency_and_price_list");const header=section("items_section"),items=section("section_break_42"),itemsNative=add(items,"items","Table");
const input=mk("input","form-control"); input.value="2";input.addEventListener("click",()=>nativeClicks.push("native input"));itemsNative.append(input);
const totals=section("totals_section");
for(const n of ["total","net_total","total_taxes_and_charges","grand_total","discount_amount"])add(totals,n,"Currency");
const terms=section("terms_section");add(terms,"payment_terms_template","Link");add(terms,"remarks","Small Text");
const attachments=mk("div","form-attachments"),attach=mk("button","add-attachment-btn");attach.addEventListener("click",()=>nativeClicks.push("attach"));attachments.append(attach);page.append(attachments);
const doc={name:"SINV-1",currency:"EGP",total:250,net_total:165,total_taxes_and_charges:17,grand_total:182,discount_amount:85,payment_terms_template:"Net 30",remarks:"Original notes",items:[{qty:2}]};
let allowWrite=true,forbidLevel=false;
const frm={doctype:"Sales Invoice",docname:"SINV-1",doc,fields_dict:fields,layout:{wrapper:[layout],sections_dict:sections},get_perm:(level,kind)=>kind==="read"&&!(level===1&&forbidLevel),has_perm:()=>allowWrite,scroll_to_field:(n)=>nativeClicks.push(n),is_new:()=>!!doc.__islocal,attachments:{parent:[attachments],get_attachments:()=>["one"]}};
const win={cur_frm:frm,frappe:{boot:{},meta:{}},format_currency:(v,c)=>v+" "+c};
const ctx=vm.createContext({window:win,document:{createElement:t=>mk(t),createElementNS:(_,t)=>mk(t)}});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../erpclick_theme/public/js/invoice_form.js"),"utf8"),ctx);
const api=win.ERPClickInvoice;
const sync=(language="ar",route=["Form","Sales Invoice",frm.docname],view="ec-view-form")=>api.sync(page,{language,route},view);
sync();
assert.ok(page.classList.contains("ec-sales-invoice"));
assert.equal(layout.querySelectorAll(".ec-invoice-document-head").length,1);
assert.equal(layout.querySelectorAll(".ec-invoice-review-wrap").length,1);
assert.equal(items.nextElementSibling.className,"ec-invoice-review-wrap");
assert.equal(customer.children.includes(customerNative),true);
assert.equal(itemsNative.children[0],input);input.click();
assert.equal(layout.querySelector(".ec-invoice-grand").textContent,"الإجمالي النهائي182 EGP");
assert.equal(layout.querySelector(".ec-invoice-note-value").textContent,"Net 30");
layout.querySelector(".ec-invoice-note-row").querySelector("button").click();
layout.querySelector(".ec-invoice-attachment-actions").querySelectorAll("button")[1].click();
assert.deepEqual(nativeClicks,["native input","payment_terms_template","attach"]);
const originalItems=JSON.stringify(doc.items),summary=layout.querySelector(".ec-invoice-review-wrap");
doc.grand_total=221.7;sync();sync();
assert.equal(layout.querySelector(".ec-invoice-review-wrap"),summary);
assert.equal(layout.querySelector(".ec-invoice-grand").textContent,"الإجمالي النهائي221.7 EGP");
assert.equal(JSON.stringify(doc.items),originalItems);assert.equal(input.value,"2");
// Read restrictions and dependency hiding are not bypassed.
fields.grand_total.df.permlevel=1;forbidLevel=true;
fields.discount_amount.df.hidden_due_to_dependency=1;
fields.payment_terms_template.get_status=()=>"None";
fields.remarks.$wrapper[0].classList.add("hide-control");allowWrite=false;
sync();
assert.equal(layout.querySelector(".ec-invoice-grand").hidden,true);
assert.equal(layout.querySelectorAll(".ec-invoice-total-row")[1].hidden,true);
assert.equal(layout.querySelectorAll(".ec-invoice-note-row").every(n=>n.hidden),true);
const addButton=layout.querySelector(".ec-invoice-attachment-actions").querySelectorAll("button")[1];
assert.equal(addButton.hidden,true);addButton.click();assert.equal(nativeClicks.length,3);
forbidLevel=false;allowWrite=true;doc.__islocal=1;sync("en");
assert.equal(layout.querySelector(".ec-invoice-document-title").textContent,"New sales invoice");
assert.equal(layout.querySelector(".ec-invoice-attachment-info").textContent,"Save the invoice first to attach files");
assert.equal(layout.querySelector(".ec-invoice-attachment-actions").querySelectorAll("button")[1].hidden,true);
assert.equal(layout.querySelectorAll(".ec-invoice-review-wrap").length,1);
sync("en",["Form","Sales Invoice","DIFFERENT"]);assert.equal(layout.querySelector(".ec-invoice-review-wrap"),null);
delete doc.__islocal;sync("en");assert.equal(layout.querySelector(".ec-invoice-document-title").textContent,"Sales invoice");
sync("en",["List","Sales Invoice","List"],"ec-view-list");
assert.equal(layout.querySelector(".ec-invoice-review-wrap"),null);assert.equal(page.classList.contains("ec-sales-invoice"),false);
assert.ok(itemsNative.contains(input));assert.ok(!customer.classList.contains("ec-invoice-field-grid"));
console.log("Passed native invoice layout: native fields/grid/events preserved, stored values, permission/dependency filtering, attachments, unsaved documents, refresh/deduplication, language and cleanup.");
// Purchase native first section has no customer_section: resolve the actual supplier.
const supplierSection=section("purchase_native_first"),supplierNative=add(supplierSection,"supplier","Link");
const billNo=add(supplierSection,"bill_no","Data"),billDate=add(supplierSection,"bill_date","Date");
const pi={...doc,name:"PINV-1",supplier:"SUP-1",bill_no:"SUP-INV-1",bill_date:"2026-12-24",__islocal:1};
win.cur_frm={...frm,doctype:"Purchase Invoice",docname:"PINV-1",doc:pi,fields_dict:{...fields,customer:undefined},is_new:()=>!!pi.__islocal};
const piSync=(language="ar",route=["Form","Purchase Invoice","PINV-1"])=>api.sync(page,{language,route},"ec-view-form");
piSync();
assert.ok(page.classList.contains("ec-purchase-invoice"));
assert.ok(page.classList.contains("ec-invoice-form"));
assert.ok(!page.classList.contains("ec-sales-invoice"));
assert.equal(layout.querySelector(".ec-invoice-document-title").textContent,"فاتورة مشتريات جديدة");
assert.ok(supplierSection.classList.contains("ec-invoice-primary-section"));
assert.ok(supplierSection.contains(supplierNative)&&supplierSection.contains(billNo)&&supplierSection.contains(billDate));
assert.ok(itemsNative.contains(input));
const prior=JSON.stringify(pi);
piSync("en");piSync("en");
assert.equal(layout.querySelectorAll(".ec-invoice-review-wrap").length,1);
assert.equal(layout.querySelector(".ec-invoice-document-title").textContent,"New purchase invoice");
assert.equal(JSON.stringify(pi),prior);
delete pi.__islocal;piSync("en");
assert.equal(layout.querySelector(".ec-invoice-document-title").textContent,"Purchase invoice");
piSync("en",["Form","Sales Invoice","PINV-1"]);
assert.equal(layout.querySelector(".ec-invoice-review-wrap"),null);
assert.ok(!page.classList.contains("ec-invoice-form"));
assert.ok(supplierSection.contains(supplierNative));
console.log("Passed Purchase Invoice reuse, native supplier/bill fields, bilingual titles, read-only and route cleanup.");
