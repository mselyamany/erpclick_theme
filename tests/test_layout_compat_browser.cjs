/* Real CSS/JS layout regression fixtures for the two v16 sidebar shapes.
 * Native CSS geometry reproduced from v16.31.0 and v16.62.0 sources.
 * Playwright Chromium: node tests/test_layout_compat_browser.cjs
 * Generate standalone fixtures for alternative local web engines:
 * node tests/test_layout_compat_browser.cjs --fixtures /tmp/ec-fixtures
 * No live Frappe server, credentials, data, DB or transactions. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const base=path.join(__dirname,"../erpclick_theme/public");
const original=path.join(base,"css/launcher.v1.12.2.css");
const current=path.join(base,"css/launcher.v1.12.4.css");
const logo="data:image/png;base64,"+fs.readFileSync(path.join(base,"images/erp-click.png")).toString("base64");
const cssFile=which=>fs.readFileSync(which,"utf8").replace(/url\("\.\.\/fonts\/([^"]+)"\)/g,(_,name)=>"url(data:font/ttf;base64,"+fs.readFileSync(path.join(base,"fonts",name)).toString("base64")+")");
const jsFile=which=>fs.readFileSync(path.join(base,"js",which),"utf8").split("/assets/erpclick_theme/images/erp-click.png").join(logo);
function make({legacy=true,ar=true,view="list",wide=false,old=false,stress=false}={}){
 const t=(a,e)=>ar?a:e;
 const older=legacy?'.body-sidebar-container.expanded .body-sidebar-placeholder{display:flex;width:var(--sidebar-width)}.body-sidebar-container.expanded .body-sidebar{position:absolute;width:var(--sidebar-width)}.body-sidebar{width:50px;gap:14px;padding:8px}':'.sidebar-hidden .body-sidebar{width:0}.sidebar-hidden .body-sidebar>*{opacity:0;transform:translateX(-10px)}';
 // Stress case intentionally adds oversized body sizing, stale native offsets
 // and an extra in-flow sibling. This is not claimed to reproduce the user's
 // exact DOM; it verifies a class of viewport escapes the previous fixture missed.
 const stressCss=stress?`html{min-width:calc(100vw + 1230px);min-height:calc(100vh + 500px)}body{min-width:calc(100vw + 1230px);min-height:calc(100vh + 500px)}.main-section{position:relative;left:1230px;top:180px;transform:translateX(10px);margin-left:160px}.external-overflow-fixture{flex:0 0 1230px;width:1230px;height:1400px;pointer-events:none}`:"";
 const nativeCss=`
 *{box-sizing:border-box} html,body{margin:0;padding:0;width:100%;height:100%;background:#f4f6fa;color:#24324b;font:14px Arial,sans-serif}
 [hidden],.hide{display:none!important}
 body{display:flex;flex-direction:row;flex-wrap:nowrap;align-items:flex-start;justify-content:flex-start;position:relative;--text-color:#24324b;--text-muted:#64748b;--border-color:#dce2ed;--card-bg:#fff;--bg-color:#fff;--sidebar-width:224px;--page-max-width:860px}
 .body-sidebar-container{display:flex;flex-direction:column;height:fit-content;width:fit-content;position:relative}
 .body-sidebar-placeholder{display:none;width:50px;height:100vh}
 .body-sidebar{display:flex;flex-direction:column;width:224px;height:100vh;background:white;position:relative}
 .body-sidebar-top{flex:1 1;overflow-y:auto;padding:8px}.body-sidebar-bottom{width:100%;padding:12px}.standard-items-band,.standard-items-sections{padding:8px}
 .sidebar-header{padding:10px}.sidebar-user-button{display:block;padding:8px;background:white;color:#34425b;border:0;width:100%}
 .dock{width:56px;height:100vh;flex:none;background:white}
 .main-section{width:100%;height:100vh;overflow:scroll;overflow-x:hidden;overflow-y:visible}
 .page-container{min-height:100%;background:#f4f6fa}
 .page-head{position:sticky;top:0;background:white}.page-head-content{height:49px;padding:0 20px;display:flex;justify-content:space-between;align-items:center;gap:10px}
 .title-area,.navbar-breadcrumbs, .navbar-breadcrumbs ol{display:flex;align-items:center;gap:8px;min-width:0;margin:0;padding:0;list-style:none;white-space:nowrap}.navbar-breadcrumbs li+li:before{content:" / ";color:#8999aa}
 .container{width:100%;max-width:var(--page-max-width);margin:0 auto}.page-body{padding:20px 0}
 .layout-main{display:flex;flex-direction:row;gap:10px}.layout-main-section-wrapper{flex:1 0 80%;width:80%}
 .layout-main-section.frappe-card{overflow:hidden;background:white}.layout-side-section{flex:0 0 170px}
 [data-page-route="Workspaces"] .layout-main{height:calc(100vh - 70px);max-width:var(--page-max-width);margin:auto}
 .workspace-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.widget{display:flex;align-items:center;min-height:60px;padding:12px}
 .widget-title{font-weight:700}.page-form{display:flex;flex-wrap:wrap;gap:8px;padding:12px}.form-control{border:1px solid #dce2ed;border-radius:7px;padding:9px;width:155px}
 .primary-action{border:0;min-height:30px;padding:7px 12px;background:#5138ea;color:#fff;border-radius:7px}
 .frappe-list{margin:0 12px}.result-container{overflow-x:auto}.result{min-width:100%;display:table;width:auto}.list-row-container{width:fit-content;min-width:100%}
 .list-row{display:flex;gap:12px;border-bottom:1px solid #dce2ed;min-height:43px;align-items:center;padding:5px 10px}
 .list-row-col{min-width:${wide?230:92}px;flex:1;white-space:nowrap}.list-subject{min-width:${wide?265:190}px}.list-row-head{color:#64748b}
 .report-wrapper{padding:8px}.dt-scrollable{overflow-x:auto}.dt-row{min-width:2600px;padding:12px}
 .form-layout{padding:12px}.form-control{max-width:100%}.form-sidebar{padding:12px}
 ${older}
 ${stressCss}`;
 const route=view==="workspace"?["Workspaces","Selling"]:view==="report"?["query-report","Sales Register"]:view==="form"?["Form","Item","ITEM-1"]:["List","Sales Invoice","List"];
 const navText=view==="workspace"?t("المبيعات","Sales"):view==="report"?t("سجل المبيعات","Sales Register"):view==="form"?t("الصنف","Item"):t("فواتير المبيعات","Sales Invoices");
 const columns=[t("رقم الفاتورة","Invoice"),t("العميل","Customer"),t("الحالة","Status"),t("تاريخ الترحيل","Posting Date"),t("الإجمالي","Total"),"ZATCA Status"];
 if(wide)columns.push(t("العملة","Currency"),t("الشركة","Company"),t("المستودع","Warehouse"),t("رقم المرجع","Reference"));
 const labels=[t("حجز الاستقبال","Reception"),t("فاتورة مبيعات","Sales Invoice"),t("كشف حركة الخزينة","Treasury"),t("كشف حساب المريض","Patient Ledger"),t("كشف حساب الطبيب","Practitioner Ledger"),t("إيراد المركز","Revenue"),t("المرتجع","Returns"),t("ديون المريض","Receivables"),t("المريض","Patient"),t("طبيب الرعاية الصحية","Practitioner"),t("نوع الخدمة","Service Type"),t("أسعار الخدمات","Service Prices"),t("بلاد المرضى","Patient Countries")];
 const row=(values,head=false)=>'<div class="list-row-container"><div class="list-row '+(head?'list-row-head':'')+'">'+values.map((v,i)=>'<span class="list-row-col '+(!i?'list-subject':'')+'">'+v+'</span>').join("")+'</div></div>';
 const result=row(columns,true)+Array.from({length:8},(_,i)=>row(["SINV-2026-"+String(i+1).padStart(4,"0"),t("عميل تجريبي","Demo Customer"),t("مسددة","Paid"),"25-12-2026","SAR 115.00","Generated",...(wide?["SAR","Demo Company","Main","REF-"+i]:[])])).join("");
 const content=view==="workspace"?'<div class="workspace-grid">'+labels.map(x=>'<div class="widget shortcut-widget-box"><span class="widget-title">'+x+'</span></div>').join("")+'</div>':view==="report"?'<div class="report-wrapper"><div class="dt-scrollable"><div class="dt-row">Native report wide data</div></div></div>':view==="form"?'<div class="form-layout"><label>Item name <input class="form-control" value="Demo item"></label><button id="save">Save</button></div>':'<div class="page-form"><input class="form-control" placeholder="'+t("العميل","Customer")+'"><input class="form-control" placeholder="'+t("الشركة","Company")+'"><input class="form-control" placeholder="'+t("الحالة","Status")+'"></div><div class="frappe-list"><div class="result-container"><div class="result">'+result+'</div></div></div>';
 const crumb=legacy?'<ul class="navbar-breadcrumbs"><li>⌂</li><li>'+t("المبيعات والعملاء","Selling")+'</li><li>'+navText+'</li></ul>':'<nav class="navbar-breadcrumbs"><ol><li>'+navText+'</li></ol></nav>';
 const band=legacy?"standard-items-sections":"standard-items-band";
 const markup=`<body class="${legacy?"":"dock-pinned dock-active"}">${stress?'<div class="external-overflow-fixture" aria-hidden="true"></div>':""}${legacy?"":'<div class="dock" id="desk-dock">Dock</div>'}<aside class="body-sidebar-container ${legacy?"expanded":"expanded sidebar-hidden"}">${legacy?'<div class="body-sidebar-placeholder"></div>':""}<div class="body-sidebar"><div class="sidebar-header">Native header</div><div class="${band}"><button id="native-global-search" class="navbar-modal-search-mobile">⌕ ${t("البحث","Search")}</button></div><div class="body-sidebar-top"><div class="sidebar-items"><button id="native-link">Native link</button></div></div><div class="body-sidebar-bottom"><div class="dropdown-navbar-user"><button class="sidebar-user-button">Administrator</button></div></div></div></aside><main class="main-section"><div class="page-container" data-page-route="${view==="workspace"?"Workspaces":route.join("/")}"><div class="page-head"><div class="page-head-content"><div class="title-area">${crumb}</div><button class="primary-action">${t("إضافة مستند","Add Document")}</button></div></div><div class="container page-body"><div class="page-wrapper"><div class="page-content"><div class="layout-main"><div class="layout-main-section-wrapper"><div class="layout-main-section frappe-card">${content}</div></div>${view==="form"?'<div class="layout-side-section"><div class="form-sidebar">Native record actions</div></div>':""}</div></div></div></div></div></main>`;
 const boot=`
 if(parent!==window && (document.hidden || location.search.includes("offscreen=1"))) window.requestAnimationFrame=callback=>setTimeout(callback,0);
 window.test= {errors:[],native:0};window.addEventListener("error",e=>test.errors.push(e.message));
 // Standard DOM polyfills only for old local test engines, no production shim.
 if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...nodes){while(this.firstChild)this.removeChild(this.firstChild);this.append(...nodes)};
 const route=${JSON.stringify(route)},lang=${JSON.stringify(ar?"ar":"en")};
 const r={sales:["Workspaces","Selling"]},mk=(route,ar,en)=>({route,ar,en,icon:"FileText"});
 const data={routes:r,extra_modules:[],module_children:{},module_panels:{sales:{id:"sales",entry_route:["List","Sales Invoice","List"],links:[mk(r.sales,"نظرة عامة","Overview"),mk(["List","Sales Invoice","List"],"فواتير المبيعات","Sales Invoices"),mk(["List","Item","List"],"الأصناف","Items"),mk(["query-report","Sales Register"],"سجل المبيعات","Sales Register")]}}};
 window.frappe={boot:{lang,erpclick_theme:{replace_desktop:true}},session:{user:"Administrator"},app:{sidebar:{wrapper:[document.querySelector(".body-sidebar-container")],current_module:"Selling"}},container:{page:document.querySelector(".page-container")},utils:{},router:{on:()=>{}},get_route:()=>route,call:async()=>({message:data}),set_route:()=>{}};
 window.testMetrics=()=>{
  const rect=sel=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth,display:getComputedStyle(e).display}};
  return {ready:!!document.querySelector(".ec-unified-menu"),width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,docClient:document.documentElement.clientWidth,sidebar:rect(".body-sidebar"),shell:rect(".body-sidebar-container"),main:rect(".main-section"),layout:rect(".layout-main"),page:rect(".page-body"),table:rect(".result-container"),placeholder:rect(".body-sidebar-placeholder"),dock:rect(".dock"),moduleCrumb:!!document.querySelector(".ec-module-crumb"),homeCrumbs:document.querySelectorAll(".ec-home-crumb").length,menus:document.querySelectorAll(".ec-unified-menu").length,errors:test.errors,docHeight:document.documentElement.scrollHeight,docClientHeight:document.documentElement.clientHeight,rootX:window.scrollX,rootY:window.scrollY,locked:document.documentElement.classList.contains("ec-viewport-lock"),body:rect("body")};
 };
 window.testViewportInteractions=()=>{
    const main=document.querySelector(".main-section"),page=document.querySelector(".page-container"),table=document.querySelector(".result-container")||document.querySelector(".dt-scrollable");
    const before=testMetrics(),failures=[];
    const require=(c,l)=>{if(!c)failures.push(l)};
    window.scrollTo(3000,3000);const panPositive=testMetrics();
    require(panPositive.rootX===0&&panPositive.rootY===0,"document positive pan");
    window.scrollTo(-3000,3000);const pan=testMetrics();
    require(pan.rootX===0&&pan.rootY===0,"document negative pan");
    require(Math.abs(before.main.l-pan.main.l)<1&&Math.abs(before.main.t-pan.main.t)<1,"main moved");
    const tall=document.createElement("div");tall.style.height="1600px";page.append(tall);
    main.scrollTop=720;
    require(main.scrollTop>100,"vertical content blocked");
    require(window.scrollY===0,"document scrolled vertically");
    require(Math.abs(main.getBoundingClientRect().top)<1,"main top moved");
    if(table){require(table.scrollWidth>table.clientWidth+20,"test data not wide");table.scrollLeft=0;table.scrollLeft=300; if(!table.scrollLeft)table.scrollLeft=-300;require(Math.abs(table.scrollLeft)>10,"horizontal data blocked");require(main.scrollLeft===0&&window.scrollX===0,"horizontal data moved shell");}
    main.scrollTop=0;tall.remove();
    const collapse=document.querySelector(".ec-nav-collapse");
    collapse.click();
    const small=testMetrics();
    require(Math.abs(small.shell.w-64)<2,"compact width");
    require(Math.abs(small.main.w+small.shell.w-small.width)<3,"compact main width");
    require(Math.abs(small.main.t)<2,"compact top");
    collapse.click();
    const again=testMetrics();require(Math.abs(again.shell.w-before.shell.w)<2,"restore width");
    const lock=again.locked;
    window.ERPClickRail.clear();
    require(!document.documentElement.classList.contains("ec-viewport-lock")&&!document.body.classList.contains("ec-unified-nav"),"lock cleanup");
    return {failures,locked:lock};
 };
 `;
 return '<!doctype html><html dir="'+(ar?'rtl':'ltr')+'" lang="'+(ar?'ar':'en')+'"><meta charset="utf-8"><style>'+nativeCss+'\n'+cssFile(old?original:current)+'</style>'+markup+'<script>'+boot+'</script><script>'+jsFile(old?"erpclick_desk.v1.12.2.js":"erpclick_desk.v1.12.4.js")+'</script></body></html>';
}
function cases(){
 const result=[];
 for(const legacy of [true,false])for(const ar of [true,false])for(const view of ["list","workspace","form","report"]){
  result.push({legacy,ar,view,wide:view==="list",name:[legacy?"legacy":"dock",ar?"ar":"en",view].join("-")});
 }
 for(const legacy of [true,false])for(const ar of [true,false])for(const view of ["list","form","report","workspace"]){
  result.push({legacy,ar,view,wide:view==="list",stress:true,name:["stress",legacy?"legacy":"dock",ar?"ar":"en",view].join("-")});
 }
 result.push({legacy:true,ar:true,view:"list",wide:true,stress:true,old:true,name:"legacy-before"});
 return result;
}
function validate(m,c){
 assert.equal(m.ready,true);assert.equal(m.menus,1);assert.equal(m.homeCrumbs,1);
 assert.ok(Math.abs(m.sidebar.t)<2,JSON.stringify(m));
 assert.ok(Math.abs(m.sidebar.h-m.height)<2,JSON.stringify(m.sidebar));
 assert.ok(Math.abs(m.main.w+m.shell.w-m.width)<3,JSON.stringify(m));
 assert.ok(Math.abs(c.ar?m.sidebar.r-m.width:m.sidebar.l)<2);
 assert.ok(Math.abs(c.ar?m.main.l:m.main.r-m.width)<2);
 assert.ok(m.documentWidth<=m.docClient+2,JSON.stringify(m));
 assert.ok(m.docHeight<=m.docClientHeight+2,JSON.stringify(m));
 assert.equal(m.locked,true);assert.equal(m.rootX,0);assert.equal(m.rootY,0);
 assert.ok(Math.abs(m.main.t)<2 && Math.abs(m.main.b-m.height)<2);
 assert.ok(Math.abs(m.body.w-m.width)<2 && Math.abs(m.body.h-m.height)<2);
 assert.ok(m.main.sw<=m.main.cw+2,JSON.stringify(m.main));
 assert.ok(m.layout.w>=m.page.w-2);
 if(c.legacy){assert.equal(m.placeholder.display,"none");assert.equal(m.moduleCrumb,false);}
 else assert.equal(m.dock.display,"none");
 if(c.wide){assert.ok(m.table.sw>m.table.cw+50,JSON.stringify(m.table));assert.ok(m.table.w<=m.layout.w+2);}
 assert.deepEqual(m.errors,[]);
}
if(process.argv[2]==="--fixtures"){
 const dir=process.argv[3];fs.mkdirSync(dir,{recursive:true});
 for(const c of cases())fs.writeFileSync(path.join(dir,c.name+".html"),make(c));
 fs.writeFileSync(path.join(dir,"cases.json"),JSON.stringify(cases()));
}else{
 (async()=>{
 const {chromium}=require("playwright");
 const browser=await chromium.launch({...process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{},headless:true,args:["--no-sandbox"]});
 try{
   for(const c of cases().filter(c=>!c.old))for(const width of [1366,1440,1920]){
     const page=await browser.newPage({viewport:{width,height:900}});
     await page.setContent(make(c));await page.waitForSelector(".ec-unified-menu");
     validate(await page.evaluate(()=>testMetrics()),c);
     const outcome=await page.evaluate(()=>testViewportInteractions());assert.deepEqual(outcome.failures,[],JSON.stringify(c));assert.equal(outcome.locked,true);await page.close();
   }
   console.log("Layout regression passed: 96 desktop cases, both sidebar shapes, RTL/LTR, workspace/form/report/wide list, no document overflow.");
 }finally{await browser.close();}
 })().catch(e=>{console.error(e);process.exitCode=1});
}
