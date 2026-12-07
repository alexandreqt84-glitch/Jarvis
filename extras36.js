// ScoreMaster v2.72.0 — SPECTACLE (feu d'artifice de victoire, écran de succès) + FEUILLE DE SCORE vivante
(function () {
  const calm = () => (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || !Core.opt("fond");
  const hap = (ms) => { try { if (!Core.opt("haptic")) return; const H = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Haptics; if (H) H.impact({ style: "HEAVY" }); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  const cols = () => document.body.dataset.mode === "autres" ? ["#38bdf8", "#22d3ee", "#2dd4bf", "#a5f3fc", "#fff", "#60a5fa"] : ["#ff5c7a", "#f59e0b", "#fde047", "#fb7185", "#fff", "#fda4af"];

  // ---- feu d'artifice ----
  function fireworks(opts) {
    opts = opts || {};
    if (calm()) return;
    let cv = document.getElementById("fw");
    if (cv) cv.remove();
    cv = document.createElement("canvas"); cv.id = "fw"; document.body.appendChild(cv);
    const ctx = cv.getContext("2d"), dpr = 1, W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
    const C = cols(), rockets = [], parts = [], total = opts.bursts || 5, t0 = performance.now();
    let launched = 0, nextAt = 0;
    const burst = (x, y, col) => {
      const n = 26 + Math.floor(Math.random() * 12), big = Math.random() < .35;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * .2, v = (big ? 3.4 : 2.2) + Math.random() * 2.6; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, dec: .008 + Math.random() * .012, c: Math.random() < .25 ? "#fff" : col, s: 1.4 + Math.random() * 1.8 }); }
      if (big) for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, v = 5 + Math.random() * 2; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, dec: .03, c: "#fde68a", s: 1.2 }); }
    };
    (function tick(t) {
      const el = t - t0;
      ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over"; 
      if (launched < total && el >= nextAt) { launched++; nextAt = el + 380 + Math.random() * 320; rockets.push({ x: W * (.15 + Math.random() * .7), y: H, ty: H * (.14 + Math.random() * .3), vy: -(9 + Math.random() * 3), c: C[Math.floor(Math.random() * C.length)] }); }
      for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.y += r.vy; r.vy *= .985; ctx.fillStyle = "#fff"; ctx.fillRect(r.x - 1, r.y, 2, 8); if (r.y <= r.ty || r.vy > -2) { burst(r.x, r.y, r.c); hap(12); rockets.splice(i, 1); } }
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.vy += .05; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.life -= p.dec; if (p.life <= 0) { parts.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, p.life * 1.4); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (el < 6500 && !document.hidden && (launched < total || rockets.length || parts.length)) requestAnimationFrame(tick); else cv.remove();
    })(t0);
  }

  // ---- victoire : secousse douce + feu d'artifice + pluie de confettis + trophée ----
  FX.fireworks = fireworks;
  FX.victory = function () {
    if (calm()) { try { FX.confetti(120); } catch (e) {} return; }
    hap(40);
    fireworks({ bursts: 5 });
    setTimeout(() => { try { FX.confetti(90); } catch (e) {} }, 500);
    setTimeout(() => { try { FX.confetti(50); } catch (e) {} }, 2200);
    const tr = document.querySelector(".trophy"); if (tr) { tr.classList.remove("shine"); void tr.offsetWidth; tr.classList.add("shine"); }
  };

  // ---- écran « Succès débloqué » ----
  const RAR = ["#9aa3b2", "#38bdf8", "#a855f7", "#f59e0b"];
  FX.badges = function (list) {
    if (!list || !list.length) return;
    const q = list.slice(), old = document.getElementById("achov"); if (old) old.remove();
    const ov = document.createElement("div"); ov.id = "achov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-live", "polite"); document.body.appendChild(ov);
    const show = () => {
      const b = q.shift(); if (!b) { ov.classList.add("out"); setTimeout(() => ov.remove(), 350); return; }
      ov.innerHTML = `<div class="rays"></div><div class="achcard"><div class="achem">${b[0]}</div><small class="achk">Succès débloqué !</small><h2>${String(b[1]).replace(/[<>&]/g, "")}</h2><p>${String(b[2] || "").replace(/[<>&]/g, "")}</p><button class="btn main" id="achok">${q.length ? "Suivant ›" : "Génial !"}</button>${q.length ? `<small class="achn">+ ${q.length} autre${q.length > 1 ? "s" : ""}</small>` : ""}</div>`;
      FX.sfx("win"); hap(30); if (!calm()) { fireworks({ bursts: 3 }); }
      ov.querySelector("#achok").onclick = show;
    };
    ov.addEventListener("click", e => { if (e.target === ov) { q.length = 0; ov.classList.add("out"); setTimeout(() => ov.remove(), 350); } });
    show();
  };

  // ---- feuille de score vivante ----
  const lastT = {};
  function animateLive() {
    const live = document.getElementById("live"); if (!live) return;
    const pid = (typeof S !== "undefined" && S.cur && S.cur.id) || "x";
    live.querySelectorAll(".lt").forEach(el => {
      const key = pid + ":" + el.dataset.i, end = Number(el.dataset.t), prev = lastT[key]; lastT[key] = end;
      if (prev === undefined || prev === end || calm()) return;
      const sc = el.querySelector(".lsc"), t0 = performance.now(); el.classList.add("bump");
      (function step(t) { const k = Math.min(1, (t - t0) / 650), v = Math.round(prev + (end - prev) * (1 - Math.pow(1 - k, 3))); sc.textContent = v; if (k < 1) requestAnimationFrame(step); })(t0);
      setTimeout(() => el.classList.remove("bump"), 900);
    });
  }
  const root = document.getElementById("root");
  if (root) new MutationObserver(() => { clearTimeout(animateLive.t); animateLive.t = setTimeout(animateLive, 30); }).observe(root, { childList: true });

  // aperçu du total pendant la saisie
  document.addEventListener("input", e => {
    const inp = e.target; if (!inp.classList || !inp.classList.contains("sc")) return;
    const lt = document.querySelector('#live .lt[data-i="' + inp.dataset.i + '"]'); if (!lt) return;
    const pv = lt.querySelector(".pv"), v = inp.value === "" ? null : Number(inp.value);
    if (v === null || isNaN(v)) { pv.textContent = ""; return; }
    const ed = typeof S !== "undefined" && S.edit, base = Number(lt.dataset.t) - (ed !== null && ed !== undefined && S.cur ? Number(S.cur.manches[ed][inp.dataset.i]) || 0 : 0);
    pv.textContent = "→ " + (Math.round((base + v) * 100) / 100);
  });
  // Entrée : champ suivant, puis validation
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const inp = e.target; if (!inp.classList || !inp.classList.contains("sc")) return;
    e.preventDefault();
    const all = [...document.querySelectorAll("input.sc")], k = all.indexOf(inp);
    if (k < all.length - 1) all[k + 1].focus(); else { const b = document.querySelector('[data-a="add"]'); if (b) b.click(); }
  });
  // après validation : curseur sur le premier champ
  const refocus = () => setTimeout(() => { if (typeof S !== "undefined" && S.page === "partie" && S.edit === null) { const f = document.querySelector("input.sc"); if (f && !f.value) { try { f.focus({ preventScroll: true }); } catch (e) {} } } }, 450);
  if (typeof ACTIONS !== "undefined" && typeof ACTIONS.add === "function") { const o = ACTIONS.add; ACTIONS.add = function () { const r = o.apply(this, arguments); refocus(); return r; }; }
})();
