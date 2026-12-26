/* Test native-like login form presentation, not authentication itself. */
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"../erpclick_theme/public/js/erpclick_login.v1.12.1.js"),"utf8");
class El {
 constructor(tag,cls=""){this.tag=tag;this.className=cls;this.children=[];this.attrs={};this.dataset={};this.events={};this.textContent="";this.value="";this.classList={
  add:name=>{if(!this.classList.contains(name))this.className=(this.className+" "+name).trim()},
  contains:name=>this.className.split(" ").includes(name)
 };}
 get childNodes(){return this.children}
 append(...xs){xs.forEach(x=>this.appendChild(x))}
 appendChild(x){x.remove();x.parentNode=this;this.children.push(x);return x}
 prepend(x){x.remove();x.parentNode=this;this.children.unshift(x)}
 remove(){if(this.parentNode){const p=this.parentNode;p.children=p.children.filter(x=>x!==this);this.parentNode=null}}
 insertBefore(x,b){x.remove();x.parentNode=this;this.children.splice(this.children.indexOf(b),0,x)}
 insertAdjacentElement(where,x){assert.equal(where,"afterend");x.parentNode=this.parentNode;this.parentNode.children.splice(this.parentNode.children.indexOf(this)+1,0,x)}
 replaceChildren(...xs){this.children=[];this.append(...xs)}
 querySelectorAll(s){return this.children.flatMap(c=>[...(c.matches(s)?[c]:[]),...c.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 matches(s){
  if(s.includes(","))return s.split(",").some(part=>this.matches(part.trim()));
  if(s.startsWith("."))return this.classList.contains(s.slice(1));
  if(s.startsWith("#"))return this.attrs.id===s.slice(1);
  const [tag]=s.split(/[.\[]/);if(tag!==this.tag)return false;
  const cl=s.match(/\.([\w-]+)/);if(cl&&!this.classList.contains(cl[1]))return false;
  for(const m of s.matchAll(/\[([\w-]+)=(?:"([^"]+)"|([^\]]+))\]/g)){if(this.attrs[m[1]]!==(m[2]||m[3]))return false}
  return true;
 }
 closest(s){return this.matches(s)?this:this.parentNode?.closest(s)||null}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==="class")this.className=String(v)}
 hasAttribute(k){return Object.hasOwn(this.attrs,k)}
 addEventListener(k,v){this.events[k]=v}
 click(){this.events.click?.()}
 focus(){this.focused=true}
}
function fixture(flags="",lang="en",href="https://example.test/login",providerOnly=false){
 const body=new El("body",flags),shell=new El("div","page-content-wrapper"),main=new El("main"),card=new El("div","login-content page-card"),head=new El("div","page-card-head");
 const logo=new El("img","app-logo"),subtitle=new El("p","page-card-subtitle"),form=new El("form","form-login"),fields=new El("div","page-card-body");
 const group=new El("div","form-group"),label=new El("label");label.setAttribute("for","login_email");const emailField=new El("div","email-field");const email=new El("input","form-control"); email.setAttribute("id","login_email");email.type="text";email.value="native-entry";
 const passGroup=new El("div","form-group"),passLabel=new El("label");passLabel.setAttribute("for","login_password");
 const passField=new El("div","password-field"),pass=new El("input","form-control");pass.setAttribute("id","login_password");pass.type="password";
 const eye=new El("svg","toggle-password"),forgot=new El("a");forgot.setAttribute("href","#forgot");
 const action=new El("button","es-button");action.setAttribute("type","submit"); action.setAttribute("data-variant","solid");
 if(!providerOnly){emailField.append(email);group.append(label,emailField);passField.append(pass,eye);passGroup.append(passLabel,passField,forgot);fields.append(group,passGroup);form.append(fields,action)}
 head.append(logo,subtitle);card.append(head,form);main.append(card);shell.append(main);body.append(shell);
 const document={body,documentElement:{lang},readyState:"complete",createElement:t=>new El(t),createElementNS:(_,t)=>new El(t),querySelector:s=>body.querySelector(s),querySelectorAll:s=>body.querySelectorAll(s)};
 const current=new URL(href),redirects=[],native=[];
 const location={pathname:current.pathname,search:current.search,href,replace:url=>redirects.push(url)};
 const window={addEventListener(){},login:{login_handlers:{200:data=>native.push(data)}}};
 const ctx=vm.createContext({window,document,location,URL,URLSearchParams});
 vm.runInContext(source,ctx);
 return {body,shell,card,head,form,email,pass,eye,label,action,forgot,subtitle,logo,window,redirects,native};
}
const f=fixture("erpclick-phone-login erpclick-username-login");
assert.equal(f.shell.querySelectorAll(".ec-login-header").length,0);
assert.equal(f.shell.querySelectorAll(".ec-login-footer").length,0);
assert.equal(f.head.querySelectorAll(".ec-login-brand").length,1);
assert.equal(f.head.querySelector(".ec-login-brand-name").textContent,"ERPClick");
assert.equal(f.head.querySelector(".ec-login-brand").querySelector("img"),f.logo);
assert.equal(f.head.querySelectorAll("img").length,1);
assert.equal(f.head.querySelectorAll(".ec-login-lock").length,0);
assert.equal(f.head.querySelectorAll("button").length,0); // no theme or locale switches
assert.equal(f.card.classList.contains("ec-login-primary-card"),true);
assert.equal(f.label.textContent,"Email or username");
assert.equal(f.email.attrs.inputmode,"text");
assert.equal(f.action.textContent,"Sign in");
assert.equal(f.form.querySelectorAll(".ec-login-mode-btn").length,2);
const [account,phone]=f.form.querySelectorAll(".ec-login-mode-btn");
assert.equal(account.attrs["aria-pressed"],"true");phone.click();
assert.equal(f.label.textContent,"Phone number");assert.equal(f.email.attrs.inputmode,"tel");assert.equal(f.email.value,"native-entry");assert.equal(f.email.type,"text");assert.equal(phone.attrs["aria-pressed"],"true");
assert.equal(f.email.focused,true);account.click();assert.equal(f.label.textContent,"Email or username");
assert.equal(f.form.querySelector("#login_password"),f.pass);
assert.equal(f.form.querySelector(".toggle-password"),f.eye);
assert.equal(f.forgot.attrs.href,"#forgot");
f.window.ERPClickLogin.init();
assert.equal(f.form.querySelectorAll(".ec-login-mode").length,1);
assert.equal(f.form.querySelectorAll(".ec-login-field-icon").length,2);
assert.equal(f.shell.querySelectorAll(".ec-login-header").length,0);
assert.equal(f.head.querySelectorAll(".ec-login-brand").length,1);
assert.equal(f.head.querySelectorAll("img").length,1);
f.window.login.login_handlers[200]({message:"Logged In",home_page:"/old"});
assert.equal(f.native[0].home_page,"/desk/desktop");
const noPhone=fixture();
assert.equal(noPhone.form.querySelector(".ec-login-mode"),null);
assert.equal(noPhone.label.textContent,"Email");
assert.equal(noPhone.email.attrs.inputmode,"email");
noPhone.window.ERPClickLogin.init();assert.equal(noPhone.form.querySelectorAll(".ec-login-field-icon").length,2);
const phoneOnly=fixture("erpclick-phone-login");
assert.equal(phoneOnly.label.textContent,"Email");
assert.equal(phoneOnly.form.querySelectorAll(".ec-login-mode-btn").length,2);
const provider=fixture("erpclick-phone-login","en","https://example.test/login",true);
assert.equal(provider.form.querySelector(".ec-login-mode"),null);
assert.equal(provider.head.querySelectorAll(".ec-login-brand").length,1);
// Simulate native cards rerendered without an image; brand remains available.
provider.head.querySelector(".ec-login-brand").remove();
provider.window.ERPClickLogin.init();
assert.equal(provider.head.querySelectorAll(".ec-login-brand").length,1);
assert.equal(provider.head.querySelectorAll("img").length,1);
// Old decoration on a cached document must not occupy layout space.
provider.shell.prepend(new El("header","ec-login-header"));
provider.shell.append(new El("footer","ec-login-footer"));
provider.head.append(new El("span","ec-login-lock"));
provider.window.ERPClickLogin.init();
assert.equal(provider.shell.querySelectorAll(".ec-login-header, .ec-login-footer").length,0);
assert.equal(provider.head.querySelectorAll(".ec-login-lock").length,0);
const ar=fixture("","ar","https://example.test/login?redirect-to=%2Fdesk%2Finvoice#forgot");
assert.equal(ar.redirects.length,1);
assert.equal(new URL(ar.redirects[0]).searchParams.get("_lang"),"en");
assert.equal(new URL(ar.redirects[0]).searchParams.get("redirect-to"),"/desk/invoice");
assert.equal(new URL(ar.redirects[0]).hash,"#forgot");
ar.window.ERPClickLogin.init();assert.equal(ar.redirects.length,1);
const noLoop=fixture("","ar","https://example.test/login?_lang=en");
assert.equal(noLoop.redirects.length,0);
const english=fixture("","en","https://example.test/login?_lang=en");
assert.equal(english.redirects.length,0);
console.log("Passed login design: single in-card brand, no outer chrome, email/username availability, conditional phone presentation, original field values and password/forgot controls, idempotence, provider-only and safe native locale redirect.");
