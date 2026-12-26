/* Layout check with actual v16 primary-action-group markup. No server needed.
 * Run: node tests/test_split_action_browser.cjs after installing Chromium. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const css=fs.readFileSync(path.join(__dirname,"../erpclick_theme/public/css/launcher.v1.12.4.css"),"utf8");
(async()=>{
const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),headless:true,args:["--no-sandbox"]});
try{
const page=await browser.newPage({viewport:{width:1200,height:700}});
await page.setContent(`<!doctype html><html lang="ar" dir="rtl"><head><style>
[hidden],.hide{display:none!important}
.es-segmented-button{display:inline-flex;gap:2px;align-items:center}
.es-button{background:black;color:white;border:1px solid black;border-radius:8px;padding:5px 12px;height:28px;font:13px Arial}
.es-button[data-theme=red]{background:#d11f35}
</style><style>${css}</style></head><body>
<div class="ec-interior-page ec-standard-view"><div class="page-head"><div class="es-segmented-button primary-action-group" role="group"><button id="main" class="es-button primary-action" data-variant="solid">أضف تدوينات المدفوعات ＋</button><button id="more" class="es-button primary-action-menu" data-variant="solid" aria-label="More Options">⌄</button></div><button id="unrelated" class="es-button">⋯</button></div></div>
<script>window.calls=[];main.onclick=()=>calls.push('main');more.onclick=()=>calls.push('menu');</script></body></html>`);
for (const dir of ["rtl","ltr"]){
await page.evaluate(dir=>document.documentElement.dir=dir,dir);
const metrics=await page.evaluate(()=>{
const a=document.querySelector("#main"),b=document.querySelector("#more");
const sa=getComputedStyle(a),sb=getComputedStyle(b),ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();
return {a:sa.backgroundColor,b:sb.backgroundColor,ah:ra.height,bh:rb.height,inner:[sa.borderStartEndRadius,sb.borderStartStartRadius],outer:[sa.borderStartStartRadius,sb.borderStartEndRadius],gap:document.documentElement.dir==="rtl"?ra.left-rb.right:rb.left-ra.right,unrelated:getComputedStyle(document.querySelector("#unrelated")).backgroundColor};
});
assert.equal(metrics.a,"rgb(82, 57, 233)");assert.equal(metrics.b,metrics.a);assert.equal(metrics.ah,metrics.bh);assert.deepEqual(metrics.inner,["0px","0px"]);assert.deepEqual(metrics.outer,["8px","8px"]);assert.ok(Math.abs(metrics.gap)<1);assert.equal(metrics.unrelated,"rgb(0, 0, 0)");
}
await page.locator("#main").click();await page.locator("#more").click();assert.deepEqual(await page.evaluate(()=>calls),["main","menu"]);
await page.evaluate(()=>{more.hidden=true});assert.equal(await page.locator("#more").isVisible(),false);assert.equal(await page.locator("#main").evaluate(e=>getComputedStyle(e).borderStartEndRadius),"8px");
await page.evaluate(()=>{more.hidden=false;main.dataset.theme="red"});assert.equal(await page.locator("#main").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(209, 31, 53)");
console.log("Passed split action: equal color and height, joined corners and both directions, independent click events, hidden option, unchanged destructive state.");
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
