/* Route resolver only: no rendering or count requests. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const context=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../erpclick_theme/public/js/module_panel.js"),"utf8"),context);
const p=context.window.ERPClickModulePanel;
const list=["List","Sales Invoice","List"],form=["Form","Sales Invoice","SINV-1"],report=["query-report","Sales Register"];
const data={module_panels:{
    accounting:{id:"accounting",entry_route:["Workspaces","Accounting"],links:[{route:list}]},
    sales:{id:"sales",entry_route:list,links:[{route:list},{route:report}]},
    stock:{id:"stock",entry_route:["List","Item","List"],links:[{route:["List","Item","List"]}]}
}};
assert.equal(p.choose(data,list,null).id,"sales");
assert.equal(p.choose(data,form,"accounting").id,"accounting");
assert.equal(p.choose(data,["Form","Item","ITEM-1"],"accounting").id,"stock");
assert.equal(p.choose(data,report,"accounting").id,"sales");
assert.equal(p.choose(data,["List","Employee"],null),null);
assert.equal(p.routeMatches(form,list),true);
assert.equal(p.sameDestination(form,list),false);
assert.equal(p.sameDestination(["List","Sales Invoice"],list),true);
assert.equal(p.routeMatches(["Tree","Account"],["List","Account","List"]),true);
assert.equal(p.sameDestination(["List","Account","Tree"],["List","Account","List"]),false);
assert.equal(p.sync,undefined);
assert.equal(p.clear,undefined);
console.log("Passed route resolution: preference, real destination vs related form, tree, report, unknown route and removal of extra rendering.");
