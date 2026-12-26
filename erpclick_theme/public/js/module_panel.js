/* Native-route resolution only. No extra cards, counts or navigation grids. */
(function () {
    "use strict";
    if (window.ERPClickModulePanel) return;
    const norm = text => String(text || "").toLowerCase().trim().replace(/[-_]+/g, " ").replace(/\s+/g," ");

    function routeMatches(current, target) {
        if (!Array.isArray(current) || !Array.isArray(target) || !current.length || !target.length) return false;
        const a = norm(current[0]), b = norm(target[0]);
        if (["list","form","tree"].includes(a) && ["list","form","tree"].includes(b)) return norm(current[1]) === norm(target[1]);
        if (a !== b) return false;
        if (a === "workspaces") return norm(current[1]) === norm(target[1]);
        return current.length === target.length && current.every((v,i) => norm(v) === norm(target[i]));
    }
    // A related record/Form highlights its list tab but must still let
    // the user return to that list. Identify the exact native destination separately.
    function sameDestination(current, target) {
        if (!routeMatches(current,target)) return false;
        const a=norm(current[0]), b=norm(target[0]);
        if (a!==b) return false;
        if (a==="list") return (norm(current[2])||"list")===(norm(target[2])||"list");
        if (a==="form") return norm(current[2])===norm(target[2]);
        return true;
    }
    function choose(data, route, preferred) {
        const panels = data?.module_panels || {};
        const candidates = Object.values(panels).filter(p => p && Array.isArray(p.links) &&
            p.links.some(link => routeMatches(route, link.route)));
        return candidates.find(p => p.id === preferred) ||
            candidates.find(p => routeMatches(route, p.entry_route)) || candidates[0] || null;
    }
    window.ERPClickModulePanel = {choose,routeMatches,sameDestination};
})();
