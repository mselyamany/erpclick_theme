/* ERPClick Sales and Purchase Invoice presentation layer. It does not replace, move,
 * copy, hide or write native field widgets, grids or transaction data.
 * The native controls, events, permissions, tabs and actions remain in charge.
 * A live read-only summary reads values already calculated by Frappe/ERPNext. */
(function () {
    "use strict";
    if (window.ERPClickInvoice) return;
    let current = null;
    const unwrap = value => value?.nodeType === 1 ? value : value?.[0] || null;
    const text = (ar,a,e) => ar ? a : e;
    const make = (tag,cls,label) => {
        const n=document.createElement(tag);n.className=cls||"";
        if(label!==undefined)n.textContent=label;return n;
    };
    const flag = v => v===true || v===1 || v==="1";
    const changed = (el,value) => {if(el.textContent!==value)el.textContent=value;};
    const visibility = (el,hidden) => {if(el.hidden!==hidden)el.hidden=hidden;};
    function icon(name) {
        const ns="http://www.w3.org/2000/svg";
        const svg=document.createElementNS(ns,"svg");
        for(const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))svg.setAttribute(k,v);
        const icons=window.ERPClickIcons||{};
        for(const [tag,attrs] of icons[name]||icons.FileText||[]) {
            const child=document.createElementNS(ns,tag);
            for(const [k,v] of Object.entries(attrs))child.setAttribute(k,v);
            svg.appendChild(child);
        }
        return svg;
    }
    function title(label,ico) {
        const h=make("div","ec-invoice-card-title");h.append(icon(ico),make("span","",label));return h;
    }
    function field(frm,name) {
        const f=frm.fields_dict?.[name];
        const w=unwrap(f?.$wrapper)||unwrap(f?.wrapper);
        if(!f?.df||!w||!current?.layout?.contains(w))return null;
        // Do not expose fields suppressed by permissions or dependencies.
        if(flag(f.df.hidden)||flag(f.df.hidden_due_to_dependency)||
            w.closest(".hide-control,.empty-section,[hidden]"))return null;
        try {
            if(typeof f.get_status!=="function" || !["Read","Write"].includes(f.get_status()))return null;
            if(typeof frm.get_perm==="function" && !frm.get_perm(f.df.permlevel||0,"read"))return null;
            if(f.tab?.hidden===true || f.tab?.is_hidden?.()===true)return null;
        }catch(_){return null;}
        return f;
    }
    function nativeSection(frm,name) {
        const w=unwrap(frm.layout?.sections_dict?.[name]?.wrapper);
        return w&&current.layout.contains(w)?w:null;
    }
    function existingSectionFor(f) {
        const w=unwrap(f?.$wrapper)||unwrap(f?.wrapper);
        return w?.closest(".form-section")||null;
    }
    function rememberClass(node,name) {
        if(!node||node.classList.contains(name))return;
        node.classList.add(name);current.classes.push([node,name]);
    }
    function nativeValue(frm,name) {
        if(!field(frm,name)) return null;
        const value=frm.doc?.[name];
        return value===undefined||value===null||value===""?"—":String(value);
    }
    function amount(frm,name) {
        const f=field(frm,name);
        if(!f)return null;
        const value=frm.doc?.[name];
        if(value===undefined||value===null||value===""||!Number.isFinite(Number(value)))return "—";
        // Use exactly the stored/native computed value, not a parallel subtotal
        // or tax calculation. Native formatting/precision where available.
        let currency="",precision;
        try {
            currency=window.frappe?.meta?.get_field_currency?.(f.df,frm.doc)||frm.doc.currency||"";
            precision=f.get_precision?.();
            if(typeof window.format_currency==="function")
                return String(window.format_currency(value,currency,precision));
        } catch(_){/* use stored value if formatter is not available */}
        return String(value)+(currency?" "+currency:"");
    }
    function bindButton(label,ico,action) {
        const b=make("button","ec-invoice-action");b.type="button";
        b.append(icon(ico),make("span","",label));
        b.addEventListener("click",()=>{if(current&&activeForm(current.page,current.route)===current.frm)action(current.frm);});
        return b;
    }
    function jump(frm,name) {
        if(field(frm,name)&&typeof frm.scroll_to_field==="function")frm.scroll_to_field(name,true);
    }
    function createSummary(ar) {
        const area=make("div","ec-invoice-review");
        const notes=make("section","ec-invoice-review-card");
        notes.append(title(text(ar,"الملاحظات والشروط","Notes & terms"),"FileText"));
        const notesBody=make("div","ec-invoice-notes-body");
        const noteRows=[
            ["payment_terms_template",text(ar,"شروط الدفع","Payment terms")],
            ["remarks",text(ar,"ملاحظات الفاتورة","Invoice remarks")],
        ].map(([name,label])=>{
            const row=make("div","ec-invoice-note-row");
            const top=make("div","ec-invoice-note-top",label);
            const edit=bindButton(text(ar,"فتح الحقل","Open field"),"ArrowRight",frm=>jump(frm,name));
            top.append(edit);
            const value=make("div","ec-invoice-note-value","—");
            row.append(top,value);notesBody.append(row);return {name,row,value,edit};
        });
        notes.append(notesBody);
        const totals=make("section","ec-invoice-review-card ec-invoice-summary");
        totals.append(title(text(ar,"ملخص الفاتورة","Invoice summary"),"Receipt"));
        const totalBody=make("div","ec-invoice-summary-body");
        const rows=[
            ["total",text(ar,"إجمالي الأصناف","Items total")],
            ["discount_amount",text(ar,"الخصم الإضافي","Additional discount")],
            ["net_total",text(ar,"صافي المبلغ","Net total")],
            ["total_taxes_and_charges",text(ar,"الضرائب والرسوم","Taxes and charges")],
            ["grand_total",text(ar,"الإجمالي النهائي","Grand total")],
        ].map(([name,label])=>{
            const row=make("div",name==="grand_total"?"ec-invoice-grand":"ec-invoice-total-row");
            const value=make("strong","ec-invoice-number","—");value.dir="auto";
            row.append(make("span","",label),value);totalBody.append(row);return {name,row,value};
        });
        totals.append(totalBody);
        area.append(notes,totals);
        const attachments=make("section","ec-invoice-attachment-shortcut");
        const attachmentTitle=title(text(ar,"المرفقات والمستندات","Attachments & documents"),"FileText");
        const attachmentText=make("span","ec-invoice-attachment-info","");
        const view=bindButton(text(ar,"عرض المرفقات","View attachments"),"ArrowRight",frm=>{
            const native=unwrap(frm.attachments?.parent);
            if(native&&current.page.contains(native))native.scrollIntoView?.({behavior:"auto",block:"center"});
        });
        const add=bindButton(text(ar,"إرفاق ملف","Attach file"),"FileUp",frm=>{
            const b=attachmentButton(frm);
            if(b)b.click(); // Native Attachments handles permissions, limits and the file dialog.
        });
        const actions=make("div","ec-invoice-attachment-actions");actions.append(view,add);
        attachments.append(attachmentTitle,attachmentText,actions);
        const wrap=make("div","ec-invoice-review-wrap");wrap.append(area,attachments);
        return {wrap,notes,notesBody,noteRows,totals,rows,attachments,attachmentText,view,add};
    }
    function visibleNative(node) {
        return node&&current?.page?.contains(node)&&!node.closest(".hide,.hidden,.hide-control,.hide-sidebar,[hidden]") &&
            (typeof node.getClientRects!=="function"||node.getClientRects().length>0);
    }
    function attachmentButton(frm) {
        if(flag(frm.doc?.__islocal))return null;
        const parent=unwrap(frm.attachments?.parent);
        const b=parent?.querySelector(".add-attachment-btn");
        try{
            if(!visibleNative(b)||b.disabled||b.getAttribute("aria-disabled")==="true"||!flag(frm.has_perm?.("write")))return null;
            if(typeof frm.attachments.max_reached==="function"&&frm.attachments.max_reached())return null;
        }catch(_){return null;}
        return b;
    }
    function updateSummary(frm,ar) {
        const review=current.review;
        if(!review)return;
        let anyTotals=false, anyNotes=false;
        for(const row of review.rows) {
            const value=amount(frm,row.name);
            visibility(row.row,value===null);
            if(value!==null){anyTotals=true;changed(row.value,value);}
        }
        visibility(review.totals,!anyTotals);
        for(const row of review.noteRows){
            const value=nativeValue(frm,row.name);
            visibility(row.row,value===null);
            if(value!==null){anyNotes=true;changed(row.value,value);}
            visibility(row.edit,typeof frm.scroll_to_field!=="function");
        }
        visibility(review.notes,!anyNotes);
        const parent=unwrap(frm.attachments?.parent);
        const saved=!flag(frm.doc?.__islocal);
        // New invoices genuinely cannot use the original attachments control
        // until saved. Do not upload ahead of native permission checks.
        const sidebarEnabled=window.frappe?.boot?.desk_settings?.form_sidebar!==false &&
            window.frappe?.boot?.desk_settings?.form_sidebar!==0 &&
            window.frappe?.boot?.desk_settings?.form_sidebar!=="0";
        const hasParent=!!parent&&current.page.contains(parent);
        visibility(review.attachments,!sidebarEnabled|| (saved&&!hasParent));
        visibility(review.view,!saved||!visibleNative(parent));
        visibility(review.add,!attachmentButton(frm));
        let label=text(ar,"احفظ الفاتورة أولًا لإرفاق الملفات","Save the invoice first to attach files");
        if(saved){
            let count;
            try{if(hasParent&&visibleNative(parent)&&typeof frm.attachments?.get_attachments==="function")count=frm.attachments.get_attachments()?.length;}catch(_){}
            label=Number.isInteger(count)?text(ar,count+" مرفقات",count+" attachments"):"";
        }
        changed(review.attachmentText,label);
        visibility(review.wrap,!anyTotals&&!anyNotes&&review.attachments.hidden);
    }
    function activeForm(page,route) {
        if(String(route?.[0]||"").toLowerCase()!=="form")return null;
        const frm=window.cur_frm||window.frappe?.cur_frm;
        if(!frm||!["Sales Invoice","Purchase Invoice"].includes(frm.doctype)||frm.in_dialog||!frm.doc)return null;
        const doctype=String(route?.[1]||"").toLowerCase().replace(/-/g," ");
        if(doctype!==frm.doctype.toLowerCase())return null;
        const layout=unwrap(frm.layout?.wrapper);
        if(!layout||!page?.contains?.(layout))return null;
        // Don't show the previous invoice while Frappe is switching documents.
        if(route[2]&&frm.docname&&String(route[2])!==String(frm.docname))return null;
        return frm;
    }
    function simpleSection(s) {
        if(!s)return false;
        // Flatten only native simple column wrappers visually. If a custom
        // layout includes tables, HTML, column labels etc, leave it intact.
        if(s.querySelector(".form-column-description,.column-label"))return false;
        return !Array.from(s.querySelectorAll(".frappe-control")).some(w=>
            ["Table","Table MultiSelect","HTML","Text Editor","Attach","Attach Image","Geolocation","Code","Signature"].includes(w.getAttribute("data-fieldtype")));
    }
    function setup(frm,page,ar,route) {
        const layout=unwrap(frm.layout.wrapper);
        const purchase=frm.doctype==="Purchase Invoice";
        const customer=purchase ? existingSectionFor(frm.fields_dict?.supplier) :
            nativeSection(frm,"customer_section")||existingSectionFor(frm.fields_dict?.customer);
        const items=existingSectionFor(frm.fields_dict.items);
        if(!customer||!items||!layout.contains(customer)||!layout.contains(items))return false;
        const details=items.parentElement;
        if(!details||!layout.contains(details))return false;
        rememberClass(page,"ec-invoice-form");
        rememberClass(page,purchase?"ec-purchase-invoice":"ec-sales-invoice");
        rememberClass(layout,"ec-invoice-layout");
        rememberClass(details,"ec-invoice-details");
        rememberClass(customer,"ec-invoice-primary-section");
        if(simpleSection(customer))rememberClass(customer,"ec-invoice-field-grid");
        const currency=nativeSection(frm,"currency_and_price_list");
        if(currency&&simpleSection(currency))rememberClass(currency,"ec-invoice-field-grid");
        rememberClass(currency,"ec-invoice-currency-section");
        rememberClass(nativeSection(frm,"accounting_dimensions_section"),"ec-invoice-dimensions");
        const header=nativeSection(frm,purchase?"sec_warehouse":"items_section")||nativeSection(frm,"items_section");
        rememberClass(header,"ec-invoice-items-head");
        rememberClass(items,"ec-invoice-items-grid");
        if(header&&header!==items&&header.nextElementSibling===items){
            rememberClass(header,"ec-invoice-joined-head");rememberClass(items,"ec-invoice-joined-grid");
        }
        // Add one missing section heading, not a duplicate of a native title.
        if(!customer.querySelector(".section-head")){
            const h=title(text(ar,"البيانات الأساسية","Invoice details"),"UserRound");
            h.classList.add("ec-invoice-section-heading");customer.prepend(h);current.added.push(h);
        }
        const banner=make("div","ec-invoice-document-head");
        const mark=make("span","ec-invoice-document-mark");mark.append(icon("FileText"));
        const labels=make("div","ec-invoice-document-labels");
        const heading=make("h2","ec-invoice-document-title");
        const sub=make("div","ec-invoice-document-name");sub.dir="auto";
        labels.append(heading,sub);banner.append(mark,labels);
        layout.prepend(banner);current.added.push(banner);
        current.banner={heading,sub};
        current.review=createSummary(ar);
        items.insertAdjacentElement("afterend",current.review.wrap);
        current.added.push(current.review.wrap);
        current.items=items;
        // Additional native sections remain directly in their original tab.
        for(const name of ["section_break_30","taxes_section","section_break_40","section_break_43","totals_section","base_totals_section","additional_discount_section","sec_tax_breakup","section_break_pxwz"])
            rememberClass(nativeSection(frm,name),"ec-invoice-native-financial");
        return true;
    }
    function clear() {
        if(!current)return;
        for(const n of current.added)n.remove();
        for(const [n,c] of current.classes)n.classList.remove(c);
        current=null;
    }
    function sync(page,state,view) {
        const route=state?.route;
        const frm=activeForm(page,route);
        if(view!=="ec-view-form"||!frm){clear();return;}
        const ar=String(state.language||"").toLowerCase().startsWith("ar");
        const layout=unwrap(frm.layout?.wrapper);
        const itemSection=existingSectionFor(frm.fields_dict?.items);
        if(!current||current.page!==page||current.layout!==layout||current.frm!==frm||current.doctype!==frm.doctype||current.ar!==ar||
            current.items!==itemSection||!layout.contains(current.review?.wrap)){
            clear();current={page,layout,frm,doctype:frm.doctype,ar,route,classes:[],added:[]};
            try{if(!setup(frm,page,ar,route)){clear();return;}}
            catch(err){clear();return;} // Leave the original form usable on unknown layouts.
        }
        current.route=route;
        const isNew=flag(frm.doc.__islocal)||flag(frm.is_new?.());
        const purchase=frm.doctype==="Purchase Invoice";
        changed(current.banner.heading,purchase?
            (isNew?text(ar,"فاتورة مشتريات جديدة","New purchase invoice"):text(ar,"فاتورة مشتريات","Purchase invoice")):
            (isNew?text(ar,"فاتورة مبيعات جديدة","New sales invoice"):text(ar,"فاتورة مبيعات","Sales invoice")));
        changed(current.banner.sub,isNew?text(ar,"غير محفوظة","Not saved"):String(frm.doc.name||frm.docname||""));
        try{updateSummary(frm,ar);}catch(_){/* Never interrupt native refresh/save. */}
    }
    window.ERPClickInvoice={sync,clear};
})();
