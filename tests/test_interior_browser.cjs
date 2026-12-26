/* Optional Chromium layout regression test. Uses a local native-v16-shaped
 * Desk fixture; no login credentials or live transactions. Run after installing
 * Playwright + Chromium: node tests/test_interior_browser.cjs [preview.png] */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const root=path.join(__dirname,"../erpclick_theme/public");
const css=fs.readFileSync(path.join(root,"css/launcher.v1.12.4.css"),"utf8");
const logo="data:image/png;base64,"+fs.readFileSync(path.join(root,"images/erp-click.png")).toString("base64");
const js=fs.readFileSync(path.join(root,"js/erpclick_desk.v1.12.4.js"),"utf8").replaceAll("/assets/erpclick_theme/images/erp-click.png",logo);
const fixtureCss=`
*{box-sizing:border-box}html,body{margin:0;height:100%;font:14px Arial,sans-serif;color:#1e293b;background:#f5f6fa}
body{display:flex;--text-color:#1e293b;--text-muted:#64748b;--border-color:#dce2ed;--card-bg:white;--bg-color:white;--sidebar-width:224px;--page-max-width:720px}
[hidden]{display:none!important}
.dock{width:56px;height:100vh;background:white;flex:none;border-inline-end:1px solid #ddd}
.body-sidebar-container{display:flex;position:relative;flex:none;width:fit-content}
.body-sidebar{background:white;width:224px;height:100vh;display:flex;flex-direction:column;overflow-x:hidden}
.sidebar-hidden .body-sidebar{width:0}.sidebar-hidden .body-sidebar>*{opacity:0}
.body-sidebar-top{flex:1;overflow:auto;padding:8px}
.body-sidebar-bottom{padding:10px}
.sidebar-header,.standard-items-band{padding:10px}
body.dock-active.dock-pinned .body-sidebar .standard-items-band>.navbar-modal-search-mobile,
body.dock-active.dock-pinned .body-sidebar .dropdown-navbar-user{display:none}
.main-section{flex:1 1 auto;min-width:0;height:100vh;overflow:auto}
.page-container{min-height:100%}.page-head{background:white;position:sticky;top:0;z-index:4}
.page-head-content{min-height:58px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 20px}
.title-area,.navbar-breadcrumbs{display:flex;align-items:center;min-width:0;gap:6px}
.page-body{padding:20px 0}.native-button,.primary-action{border:1px solid #dce2ed;border-radius:7px;background:white;padding:8px 13px;font:inherit;cursor:pointer}
.layout-main-section.frappe-card{padding:14px}
.form-layout .section-head,.form-layout .section-body{max-width:var(--page-max-width);margin:auto}
.section-body{display:flex;gap:14px;flex-wrap:wrap;padding:12px}
.form-section{padding:8px}.form-column{flex:1 1 180px}.form-control{width:100%;padding:9px}
.form-grid{margin:10px 0;border:1px solid #dce2ed}.grid-heading-row,.grid-row{display:flex;gap:10px;padding:12px}
.form-sidebar{padding:12px;margin:12px 0}
.list-row-head,.list-row{display:flex;justify-content:space-between;padding:12px;border-bottom:1px solid #e4e7ed}
`;
const header=(title,action)=>`<div class="page-head"><div class="page-head-content"><div class="title-area"><nav class="navbar-breadcrumbs">${title}</nav></div><button class="primary-action" id="native-action">${action}</button></div></div>`;
const list=`<div class="page-container" id="list">${header("دليل الحسابات","إضافة حساب")}<div class="page-body"><div class="layout-main-section frappe-card"><button id="open-invoice" class="native-button">فتح الفاتورة</button><div class="frappe-list"><div class="list-row-head"><span>الحساب</span><span>النوع</span></div><div class="list-row"><span>الأصول</span><span>Asset</span></div></div></div></div></div>`;
const form=`<div class="page-container" id="form" hidden>${header("فاتورة مبيعات","حفظ")}<div class="page-body"><div class="layout-main-section frappe-card std-form-layout"><div class="form-layout"><div class="form-page"><div class="form-section card-section"><div class="section-head">بيانات الفاتورة</div><div class="section-body"><label class="form-column">العميل<input class="form-control" value="عميل تجريبي"></label><label class="form-column">التاريخ<input type="date" class="form-control" value="2026-12-24"></label></div></div><div class="form-section card-section"><div class="section-head">الأصناف</div><div class="form-grid"><div class="grid-heading-row">الصنف · الكمية · السعر</div><div class="grid-row"><input class="form-control" id="quantity" value="2"><input class="form-control" value="100"></div></div></div></div></div><div class="form-sidebar"><button id="attach" class="native-button">المرفقات</button></div></div></div></div>`;
const html=`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>${fixtureCss}\n${css}</style></head>
<body class="dock-pinned dock-active"><div id="desk-dock" class="dock">Dock</div><div class="body-sidebar-container sidebar-hidden"><div class="body-sidebar" inert><div class="sidebar-header">Native header</div><div class="standard-items-band"><button class="navbar-modal-search-mobile">Native search</button></div><div class="body-sidebar-top"><div class="sidebar-items"><button id="native-link">Native transaction</button></div></div><div class="body-sidebar-bottom"><div class="dropdown-navbar-user"><button class="sidebar-user-button">Administrator</button></div></div></div></div>
<div class="main-section">${list}${form}<div class="page-container" id="desktop" hidden>${header("Desktop","")}</div><div class="page-container" id="pos" hidden>${header("POS","Pay")}</div></div>
<script>
let route=["List","Account","Tree"],handler;window.actions=[];window.calls=[];
const mk=(route,ar,en)=>({route,ar,en,icon:"FileText"});
const routes={accounting:["Workspaces","Accounting"],sales:["Workspaces","Selling"]};
const acc=[mk(routes.accounting,"نظرة عامة","Overview"),mk(["List","Account","Tree"],"دليل الحسابات","Chart of Accounts"),mk(["List","Journal Entry","List"],"القيود اليومية","Journal Entries"),mk(["query-report","General Ledger"],"دفتر الأستاذ","General Ledger")];
const sales=[mk(routes.sales,"نظرة عامة","Overview"),mk(["List","Sales Invoice","List"],"فواتير المبيعات","Sales Invoices"),mk(["List","Customer","List"],"العملاء","Customers")];
const data={routes,extra_modules:[],module_children:{},module_panels:{accounting:{id:"accounting",entry_route:acc[1].route,links:acc},sales:{id:"sales",entry_route:sales[1].route,links:sales}},user:"Administrator",full_name:"Administrator"};
window.frappe={boot:{lang:"ar",erpclick_theme:{replace_desktop:true}},session:{user:"Administrator"},app:{sidebar:{wrapper:[document.querySelector(".body-sidebar-container")],current_module:"Accounting"}},container:{page:document.querySelector("#list")},utils:{},router:{on:(event,cb)=>handler=cb},get_route:()=>route,call:async(method)=>{calls.push(method);return {message:data}},set_route:next=>{route=Array.isArray(next)?next:[next];const selector=route[0]==="desktop"?"#desktop":route[0]==="Form"?"#form":route[0]==="point-of-sale"?"#pos":"#list";document.querySelectorAll(".page-container").forEach(p=>p.hidden=true);frappe.container.page=document.querySelector(selector);frappe.container.page.hidden=false;handler?.();}};
document.querySelector("#open-invoice").onclick=()=>frappe.set_route(["Form","Sales Invoice","SINV-1"]);
document.querySelector("#form .primary-action").onclick=()=>actions.push("save");
document.querySelector("#attach").onclick=()=>actions.push("attach");
document.querySelector("#native-link").onclick=()=>actions.push("native");
</script><script>${js}</script></body></html>`;
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),headless:true,args:["--no-sandbox"]});
 try{
    const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));await page.setContent(html);
    await page.waitForSelector(".ec-unified-menu");
    assert.equal(await page.locator(".ec-unified-menu").count(),1);
    assert.equal(await page.locator("#desk-dock").isVisible(),false);
    assert.equal(await page.locator(".body-sidebar-top").isVisible(),false);
    assert.equal(await page.locator(".sidebar-user-button").isVisible(),true);
    const widths=await page.evaluate(()=>{const s=document.querySelector(".body-sidebar-container").getBoundingClientRect(),m=document.querySelector(".main-section").getBoundingClientRect();return [s.left,s.right,m.left,m.right,innerWidth]});
    assert.equal(widths[1],widths[4]);assert.equal(widths[2],0);assert.ok(Math.abs(widths[0]-widths[3])<2);
    assert.equal(await page.locator(".ec-nav-link.is-active").textContent(),"دليل الحسابات");
    await page.locator(".ec-nav-more").click();assert.equal(await page.locator(".body-sidebar-top").isVisible(),true);
    assert.equal(await page.locator(".ec-nav-links").isVisible(),false);
    await page.locator("#native-link").click();await page.locator(".ec-nav-more").click();
    await page.locator(".ec-nav-search-input").fill("General Ledger");assert.equal(await page.locator(".ec-nav-link:visible").count(),1);
    await page.locator(".ec-nav-search-input").fill("");
    await page.locator(".ec-nav-collapse").click();assert.ok((await page.locator(".body-sidebar-container").boundingBox()).width<80);
    await page.locator(".ec-nav-collapse").click();
    await page.locator("#open-invoice").click();await page.waitForSelector("#form .ec-home-link");
    assert.equal(await page.locator(".ec-unified-menu").count(),1);assert.equal(await page.locator(".ec-nav-select").inputValue(),"sales");
    assert.equal(await page.locator("#form .form-control").first().inputValue(),"عميل تجريبي");
    await page.locator("#quantity").fill("3");await page.locator("#form .primary-action").click();await page.locator("#attach").click();
    assert.deepEqual(await page.evaluate(()=>actions),["native","save","attach"]);
    assert.equal(await page.locator("#quantity").inputValue(),"3");
    if(process.argv[2])await page.screenshot({path:process.argv[2],fullPage:true});
    await page.evaluate(()=>{frappe.boot.lang="en";document.documentElement.dir="ltr";frappe.set_route(["Form","Sales Invoice","SINV-2"])});
    await page.waitForSelector(".ec-menu-ltr");
    assert.equal(await page.locator(".body-sidebar-container").evaluate(e=>e.getBoundingClientRect().left),0);
    assert.equal(await page.locator(".ec-nav-link.is-active").textContent(),"Sales Invoices");
    await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>!document.body.classList.contains("ec-unified-nav"));
    assert.equal(await page.locator(".ec-unified-menu").count(),0);
    await page.setViewportSize({width:1440,height:900});await page.waitForSelector(".ec-unified-menu");
    await page.evaluate(()=>frappe.set_route(["point-of-sale"]));await page.waitForFunction(()=>!document.body.classList.contains("ec-unified-nav"));
    assert.equal(await page.locator("#desk-dock").isVisible(),true);
    await page.evaluate(()=>frappe.set_route(["Form","Sales Invoice","SINV-3"]));await page.waitForSelector(".ec-unified-menu");
    await page.locator("#form .ec-home-link").click();await page.waitForSelector(".erpclick-root:not([hidden])");
    assert.equal(await page.locator(".ec-unified-menu").count(),0);
    assert.deepEqual(errors,[]);console.log("Passed browser layout: one column, no gap, both directions, form controls, search, native fallback, mobile/POS, launcher.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
