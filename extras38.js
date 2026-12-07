// ScoreMaster v2.74.0 — ANIMATION DE LANCEMENT PLUS LÉGÈRE (APK) : plus de gel ni de saccades.
// L'animation est créée par apk-pont.js ; ici on l'allège sans toucher au workflow :
//  - l'appli en dessous est masquée pendant l'intro (rien d'autre à dessiner),
//  - la timeline est accélérée (≈ 4 s au lieu de 6,2 s) et se ferme toute seule,
//  - les décors coûteux (étoiles, symboles, rayons) sont retirés,
//  - elle est sautée si « Fond et effets animés » est coupé, en mode éco, ou si l'appareil est lent.
(function () {
  const html = document.documentElement;
  const ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const slow = () => { try { const d = JSON.parse(ls("sm_autoeco") || "null"); return !!(d && d.eco && ls("sm_eco") !== "off"); } catch (e) { return false; } };
  const lite = () => html.classList.contains("eco") || ls("sm_eco") === "on" || slow() || (typeof Core !== "undefined" && !Core.opt("fond"));
  let timer = 0;

  function setup(o) {
    if (o.__lite) return; o.__lite = true;
    html.classList.add("smi-on");
    const skip = lite();
    if (skip) o.classList.add("liteout");
    // accélère toutes les animations de l'intro (2 images pour que le navigateur les ait créées)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      try { if (o.getAnimations) o.getAnimations({ subtree: true }).forEach(a => { try { a.playbackRate = skip ? 4 : 1.45; } catch (e) {} }); } catch (e) {}
    }));
    clearTimeout(timer);
    timer = setTimeout(() => { try { o.click(); } catch (e) {} }, skip ? 450 : 4300);
    // sécurité : si elle traîne, on force la sortie et on libère l'appli
    setTimeout(() => { try { o.click(); } catch (e) {} html.classList.remove("smi-on"); }, 7000);
  }
  function done() { html.classList.remove("smi-on"); clearTimeout(timer); }

  new MutationObserver(ms => {
    ms.forEach(m => {
      m.addedNodes.forEach(n => { if (n.id === "smIntro") setup(n); });
      m.removedNodes.forEach(n => { if (n.id === "smIntro") done(); });
    });
  }).observe(document.body, { childList: true });
  const ex = document.getElementById("smIntro"); if (ex) setup(ex);

  // la mesure de fluidité ne doit pas tourner pendant l'intro (elle la jugeait « lente » à tort)
  if (typeof ACTIONS !== "undefined" && ACTIONS.fltest) { const o = ACTIONS.fltest; ACTIONS.fltest = function () { const a = arguments; if (html.classList.contains("smi-on")) { setTimeout(() => o.apply(null, a), 4500); return; } return o.apply(this, a); }; }
})();
