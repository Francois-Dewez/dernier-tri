{
// Aucune date ni donnée personnelle dans ce fichier : elles arrivent par le carnet (date d'examen ou code).
const VERSION = 10;
let EXAM = null, PLAN = {};
const COUL = ["#9b2226", "#1f5f7a", "#7a4a12", "#2d6a4f", "#5d3f8c", "#a03a5b", "#0b6462", "#8f3d0f", "#34509a", "#6b5310", "#7d2f7a", "#374d5c"];

// ---------- outils ----------
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Espaces insécables avant la ponctuation double, pour éviter un « ? » seul en début de ligne.
const fr = (s) => String(s).replace(/« /g, "«\u00a0").replace(/ ([»?!:;%])/g, "\u00a0$1");
const esc = (s) => fr(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mel = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pl = (n, m) => `${n} ${m}${n > 1 ? "s" : ""}`;
const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const num = (s) => { const [a, m, j] = s.split("-").map(Number); return Math.round(Date.UTC(a, m - 1, j) / 864e5); };
const auj = () => num(jour());
const hsh = (s) => { let x = 5381; for (const c of s) x = (x * 33 ^ c.codePointAt(0)) >>> 0; return x.toString(36); };
DATA.forEach((t, i) => { t.c = COUL[i]; t.q.forEach((q) => { q.th = t; q.k = t.id + "-" + hsh(q.t + q.q + (q.pre || "")); }); });
const TH = Object.fromEntries(DATA.map((t) => [t.id, t])), TOUT = DATA.flatMap((t) => t.q);

// ---------- sauvegarde (nom propre à ce jeu : les autres jeux partagent la même adresse) ----------
const NOM = "dernier-tri-reseaux1-v1", neuf = () => ({ v: 1, jeu: "dernier-tri", b: {}, enq: {}, vu: [], j: {}, ex: [], or: {}, rec: 0, recs: {}, mn: 3 });
let S = neuf();
const objet = (x) => x && typeof x === "object" && !Array.isArray(x);
const bon = (x) => objet(x) && x.v === 1 && x.jeu === "dernier-tri" ? { ...neuf(), ...x, b: objet(x.b) ? x.b : {}, enq: objet(x.enq) ? x.enq : {}, j: objet(x.j) ? x.j : {}, or: objet(x.or) ? x.or : {}, recs: objet(x.recs) ? x.recs : {}, ex: Array.isArray(x.ex) ? x.ex : [], vu: Array.isArray(x.vu) ? x.vu.filter((i) => TH[i]) : [], rec: +x.rec || 0 } : null;
try { S = bon(JSON.parse(localStorage.getItem(NOM))) || S; } catch (e) { /* pas de mémoire : on joue quand même */ }
const perso = () => { const p = objet(S.perso) ? S.perso : {}; EXAM = /^\d{4}-\d\d-\d\d$/.test(p.exam) ? p.exam : null; PLAN = objet(p.plan) ? p.plan : {}; };
perso();
const sauve = () => { try { localStorage.setItem(NOM, JSON.stringify(S)); } catch (e) { /* idem */ } };
const compte = () => { S.j[jour()] = (S.j[jour()] || 0) + 1; };
const voir = (t) => { if (!S.vu.includes(t.id)) { S.vu.push(t.id); sauve(); } };
// Boîtes de Leitner : plus on réussit, plus on attend, mais tout revient avant l'examen.
const ATT = [0, 1, 2, 4, 7, 12];
function note(q, ok) {
 if (!q.k) return;
 const b = S.b[q.k] || { n: 0, e: 0, d: 0 }, reste = EXAM ? num(EXAM) - 1 - auj() : 99;
 // Réussir deux fois le même jour ne compte qu'une fois : sinon la question partirait trop loin.
 b.n = ok ? (b.n && b.j === auj() ? b.n : Math.min(5, b.n + 1)) : 0; if (ok) b.j = auj(); else b.e++;
 b.d = ok ? auj() + (reste > 0 ? Math.min(ATT[b.n], reste) : Math.min(ATT[b.n], 3)) : auj();
 S.b[q.k] = b; compte(); sauve();
}
const maitre = (t) => t.q.filter((q) => (S.b[q.k] || {}).n >= 1).length / t.q.length;
const crans = (t) => { const m = maitre(t); return (m >= .3) + (m >= .6) + (m >= .85 && !!S.enq[t.id]); };
const faibles = () => TOUT.filter((q) => { const b = S.b[q.k]; return b && b.e && b.n < 2; }).sort((a, b) => S.b[b.k].e - S.b[a.k].e);
const enRetard = () => TOUT.filter((q) => S.b[q.k] && S.b[q.k].d <= auj());
const du = (q) => { const b = S.b[q.k]; return !b ? 1 : b.d <= auj() ? 2 + Math.min(b.e, 4) : 0; };
const serie = () => { let n = 0; const d = new Date(); if (!S.j[jour(d)]) d.setDate(d.getDate() - 1); while (S.j[jour(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };
const choisir = (l, n) => l.map((q) => [du(q) + Math.random() * 1.5, q]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);

// ---------- affichage ----------
const app = $("#app"); let stop = null;
const IC = { accueil: '<path d="M3 10 12 4l9 6v11H3zM7 21v-8h10v8M7 17h10"/>', defi: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>', labo: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M12 15h5"/>', examen: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>', carnet: '<path d="M5 4h13v16H5zM9 4v16M12 9h3M12 13h3"/>' };
const NAV = [["accueil", "Centre"], ["defi", "Défi"], ["labo", "Labos"], ["examen", "Examen"], ["carnet", "Carnet"]];
function aff(h, on, c) { if (stop) { stop(); stop = null; } app.innerHTML = h; app.style.setProperty("--c", c || "#12404a"); $("#nav").innerHTML = NAV.map(([i, n]) => `<a href="#${i}" ${on === i ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[i]}</svg>${n}</a>`).join(""); scrollTo(0, 0); }
const tete = (h1, p, ret) => `<div class="top"><div class="w">${ret || ""}<h1>${h1}</h1><p>${p}</p></div></div>`;
const PIGEON = `<svg class="pigeon" viewBox="0 0 120 110" role="img" aria-label="Un pigeon facteur avec sa casquette et sa sacoche"><path d="M20 78C4 80 2 92 2 92l26-4z" fill="#5f7f88"/><path d="M24 84c-6-28 20-44 44-38 22 6 24 40 0 48-18 6-40 4-44-10z" fill="#9db7bd"/><path d="M34 70c14-10 34-6 38 8-8 12-30 14-38-8z" fill="#5f7f88"/><path d="M66 60c-4-26 6-38 20-38 16 0 20 18 14 30-4 10-10 18-20 22z" fill="#9db7bd"/><path d="M70 58c8 6 20 6 28-2-3 9-9 15-18 18z" fill="#3f9c86"/><circle cx="90" cy="38" r="5" fill="#fff"/><circle cx="91" cy="38" r="2.600" fill="#10242a"/><path d="m101 38 15 6-16 4z" fill="#f2a03d"/><path d="M70 30c0-20 34-22 36-4z" fill="#c62b2b"/><path d="M98 24c10 0 16 4 18 8l-20-1z" fill="#8e1c1c"/><path d="M72 52 40 88" stroke="#6b3f14" stroke-width="4"/><rect x="26" y="76" width="30" height="20" rx="3" fill="#b77a3b"/><path d="m26 79 15 9 15-9" fill="none" stroke="#6b3f14" stroke-width="2.500"/><path d="M58 94v12m-6 0h12M74 90v16m-6 0h12" stroke="#f2a03d" stroke-width="3.500" fill="none"/></svg>`;
const heure = () => { const d = new Date(), h = (d.getHours() % 12) * 30 + d.getMinutes() / 2, m = d.getMinutes() * 6; return `<svg class="horloge" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="#fff" stroke="#0a2228" stroke-width="6"/>${[...Array(12)].map((_, i) => `<path d="M40 11v5" stroke="#10242a" stroke-width="3" transform="rotate(${i * 30} 40 40)"/>`).join("")}<path d="M40 42V24" stroke="#10242a" stroke-width="5" transform="rotate(${h} 40 40)"/><path d="M40 43V16" stroke="#c62b2b" stroke-width="3" transform="rotate(${m} 40 40)"/></svg>`; };

// Que faire aujourd'hui ? Le plan du code perso passe d'abord, sinon on calcule.
function conseil() {
 const j = EXAM ? num(EXAM) - auj() : null, p = PLAN[jour()], ret = enRetard().length, reste = DATA.filter((t) => crans(t) < 2), t = reste[0], b = [];
 const lienT = (x) => [`guichet-${x.id}`, `Guichet ${x.ch} : ${x.court || x.nom}`];
 if (Array.isArray(p)) { (p[2] || []).filter((i) => TH[i]).forEach((i) => b.push(lienT(TH[i]))); if (p[3]) b.push([p[3], { examen: "Examen blanc", defi: "Défi rapide", carnet: "Ouvrir le carnet", revision: "Courrier du jour", oral: "Défense orale" }[p[3]] || "Continuer"]); return [p[0], p[1], b.length ? b : [["defi", "Défi rapide"]]]; }
 const rev = ret ? [["revision", `Courrier du jour (${Math.min(ret, 15)})`]] : [];
 if (j !== null && j < 0) return ["Prépare la défense", "L’écrit est passé. Entraîne-toi à configurer, et surtout à expliquer à voix haute.", [["oral", "Défense orale"], ["labo-terminal", "Mini-terminal"]]];
 if (j === 0) return ["C’est aujourd’hui", "Relis les pièges, respire, et vas-y. Pas de nouveau chapitre.", [["carnet", "Relire les pièges"]]];
 if (j === 1) return ["Dernier passage", "Relis les pièges, reprends tes points faibles, puis dors.", [["carnet", "Pièges et points faibles"], ...rev]];
 if (j !== null && j <= 4) return ["Dernière ligne droite", "Un examen blanc, puis tes points faibles.", [["examen", "Examen blanc"], ...rev]];
 if (!t) return ["Entretenir", "Tous les guichets tournent. Garde la main, et parle à voix haute.", [...rev, ["examen", "Examen blanc"], ["oral", "Défense orale"]].slice(0, 2)];
 const parJour = j ? Math.max(1, Math.ceil(reste.length / Math.max(1, j - 4))) : 0;
 return [t.nom, `${S.vu.includes(t.id) ? "Continue ce chapitre." : "Nouveau chapitre : lis l’essentiel, puis l’enquête."}${parJour ? ` Rythme : ${parJour} chapitre${parJour > 1 ? "s" : ""} par jour pour finir 4 jours avant.` : ""}`, [lienT(t), ...rev]];
}
// Le colis derrière le rideau, avec deux notions du chapitre sur l'étiquette.
const colis = (t) => `<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M6 8h28v18H6z" fill="#b77a3b"/><path d="M6 8 11 3h18l5 5z" fill="#d79a57"/><path d="M17 3h6v5h-6z" fill="#e8c48f"/><rect x="7.200" y="9" width="25.600" height="16" rx="1" fill="#fff"/><text x="20" y="16">${esc(t.colis[0])}</text><text x="20" y="23.500">${esc(t.colis[1])}</text></svg>`;
function accueil() {
 const j = EXAM ? num(EXAM) - auj() : null, fi = faibles().length, ouv = DATA.filter((t) => crans(t) === 3).length, [ti, tx, li] = conseil();
 aff(`<div class="hall"><div class="w"><div class="mur"><div><h1>Dernier Tri</h1><p>${j === null ? (ouv ? "" : "Le centre est dans le noir. Rallume les guichets.") : j > 1 ? `Examen dans ${j} jours.` : j === 1 ? "Examen demain." : j === 0 ? "L’examen, c’est aujourd’hui." : "Écrit passé, place à l’oral."} ${ouv ? `${pl(ouv, "guichet")} sur 12 ${ouv > 1 ? "allumés" : "allumé"}.` : ""}</p></div>${heure()}</div>
 <section class="etiq"><div><small>Aujourd’hui</small><h2>${esc(ti)}</h2><p>${esc(tx)}</p></div><div class="row">${li.map(([h, n], i) => `<a class="btn ${i ? "sec" : "pri"}" href="#${esc(h)}">${esc(n)}</a>`).join("")}</div>${j === null ? '<a class="lien" href="#carnet">Indique ta date d’examen</a>' : ""}</section>
 <div class="guichets">${DATA.map((t) => { const n = crans(t); return `<button class="gui n${n}" style="--d:${t.c}" data-go="guichet-${t.id}" aria-label="Guichet ${t.ch}, ${esc(t.nom)} : niveau ${n} sur 3"><span class="num">${t.ch}</span><span class="vit"><i class="rid"></i>${n ? colis(t) : ""}</span><span class="nom">${t.court || t.nom}</span></button>`; }).join("")}</div></div>
 <div class="tapis" aria-hidden="true">${PIGEON}<i style="--x:46%;--l:38px"></i><i style="--x:62%;--l:54px"></i><i style="--x:84%;--l:30px"></i></div></div>
 <div class="w"><div class="stats"><div><b>${serie()}</b>jour${serie() > 1 ? "s" : ""} d’affilée</div><div><b>${S.j[jour()] || 0}</b>réponses aujourd’hui</div><div><b>${S.rec}</b>record en défi</div></div>
 <div class="acts"><a class="btn" href="#oral">Défense orale</a>${fi ? `<a class="btn" href="#carnet">${pl(fi, "point faible").replace("point faibles", "points faibles")}</a>` : `<a class="btn" href="#labo">Les labos</a>`}</div>
 <p class="mut">Le rideau de chaque guichet monte en trois fois : 30 %, puis 60 % des questions réussies, puis 85 % avec l’enquête résolue.</p></div>`, "accueil");
}
function guichet(t) {
 const n = Math.round(maitre(t) * 100), c = crans(t), nx = c === 0 ? "30 % pour le 1er niveau" : c === 1 ? "60 % pour le 2e niveau" : c === 2 ? "85 % et l’enquête pour allumer le guichet" : "guichet allumé";
 aff(`${tete(t.nom, fr(t.idee), '<a href="#accueil">← Centre de tri</a>')}
 <div class="w"><div class="acts"><a class="btn pri" href="#enquete-${t.id}">${S.enq[t.id] ? "Rejouer l’enquête" : "Enquête"}</a><a class="btn pri" href="#entrainement-${t.id}">S’entraîner</a>${t.lab ? `<a class="btn" href="#labo-${t.lab}">Labo</a>` : ""}${t.q.some((q) => q.t === "calc") ? `<a class="btn" href="#calculs-${t.id}">Calculs</a>` : ""}${t.q.some((q) => q.t === "cmd") ? `<a class="btn" href="#commandes-${t.id}">Commandes</a>` : ""}<a class="btn" href="#cartes-${t.id}">Cartes</a></div>
 <div class="bar" role="img" aria-label="${n} % réussi"><i style="width:${n}%"></i></div><p class="mut">${n} % des questions réussies · ${nx}${S.enq[t.id] ? ` · enquête : ${S.enq[t.id]} sur ${t.enq.et.length} du premier coup` : ""}</p>
 <div class="carte-p"><h2>${fr(t.image[0])}</h2><p>${fr(t.image[1])}</p></div>
 <h2>L’essentiel</h2><ul class="pts">${t.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul><div class="piege"><h3>Le piège</h3><p>${esc(t.piege)}</p></div>${t.anecdote ? `<div class="anec"><h3>L’anecdote : ${esc(t.anecdote[0])}</h3>${t.anecdote.slice(1).map((x) => `<p>${esc(x)}</p>`).join("")}</div>` : ""}
 <label class="tog"><input type="checkbox" id="vu" ${S.vu.includes(t.id) ? "checked" : ""}>J’ai vu ce chapitre (il entre dans les défis)</label></div>`, "accueil", t.c);
 $("#vu").onchange = (e) => { S.vu = S.vu.filter((i) => i !== t.id); if (e.target.checked) S.vu.push(t.id); sauve(); };
}

// ---------- une question, tous formats ----------
// Une question « calc » reçoit ici ses valeurs. x.src garde la question d'origine pour la répétition espacée.
const tirer = (q) => { if (q.t !== "calc") return q; const x = CALC.faire(q.g); return { ...x, t: x.o ? "qcm" : "saisie", k: q.k, kk: x.k, th: q.th, src: q, calc: 1 }; };
const typ = (q) => q.src ? q.kk : q.k;
const cle = (q) => q.src || q;
const attr = (k) => `type="text" inputmode="${{ ip: "decimal", num: "numeric", bin: "numeric" }[k] || "text"}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"`;
const PH = { ip: "192.168.1.0", num: "nombre", bin: "8 bits", hex: "2 chiffres", v6: "2001:db8::", v6id: "0000:0000:0000:0000" };
// Ce qui est faux dans une réponse tapée : la réponse avec ses erreurs en rouge, puis une phrase par erreur.
const fautes = (txt, q) => { if (!String(txt).trim()) return ""; const x = q.t === "saisie" ? CORRIGE.saisie(txt, q, typ(q)) : CORRIGE.commande(txt, q.t === "erreur" ? q.c : q.r); return `<div class="faute"><p>Ta réponse : <code>${x.seg.map(([t, ok]) => (ok ? esc(t) : `<mark>${esc(t)}</mark>`)).join("")}</code></p>${x.msg.length ? `<ul>${x.msg.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}</div>`; };
const bonneRep = (q) => q.t === "qcm" ? q.o[0] : q.t === "carte" ? q.r : q.t === "expl" ? q.m : q.t === "ordre" ? q.o.join(" → ") : q.t === "relie" ? q.p.map((x) => x.join(" : ")).join(" · ") : q.t === "tri" ? q.i.map((x) => x[0] + " : " + q.c[x[1]]).join(" · ") : q.t === "erreur" ? q.l[q.n].trim() + (q.c ? " → " + q.c[0] : "") : q.r[0];
const avant = (q) => (q.pre ? `<pre class="code">${esc(q.pre)}</pre>` : "") + `<p class="q">${esc(q.q)}</p>`;
const pasapas = (q, z, vu) => { if (!q.pas) return; const d = document.createElement("div"); d.className = "pas"; let n = 0; const m = () => { d.innerHTML = (n ? `<ol>${q.pas.slice(0, n).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : "") + (n < q.pas.length ? `<button type="button">${n ? "Étape suivante" : "Aide-moi pas à pas"}</button>` : ""); const b = $("button", d); if (b) b.onclick = () => { n++; vu(); m(); }; }; m(); z.append(d); };
const theorie = (q) => `<div class="exp theo"><b>Pour mieux comprendre</b>${q.plus.map((x) => `<p>${esc(x)}</p>`).join("")}</div>`;
function poser(z, q0, fini) {
 const q = tirer(q0); let aide = false;
 const exp = (ok, t, faux = "") => {
  const vrai = ok && !aide; note(cle(q), vrai); q.faux = faux;
  $$(".pas", z).forEach((x) => x.remove());
  const d = document.createElement("div"); d.innerHTML = `<div class="exp ${ok ? "o" : "n"}" role="status"><b>${ok ? (aide ? "Juste, avec de l’aide" : mel(["Bien distribué !", "Tamponné !", "Arrivé à bon port !"])[0]) : "Retour à l’expéditeur"}</b>${faux}<p>${esc(t)}${ok && aide ? " La question reviendra, pour la faire seul." : ""}</p>${!ok && q.pas ? `<ol>${q.pas.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}</div><button class="pri full" data-s>Continuer</button>`;
  z.append(d); const b = $("[data-s]", d); b.onclick = () => fini(vrai, q); b.focus({ preventScroll: true }); d.scrollIntoView({ block: "nearest" });
 };
 z.innerHTML = `${avant(q)}<div class="z"></div>`; const r = $(".z", z);
 if (q.t === "qcm") {
  r.className = "opts"; r.innerHTML = mel(q.o.map((x, i) => [x, i])).map(([x, i]) => `<button data-i="${i}">${esc(x)}</button>`).join("");
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; $$("button", r).forEach((x) => { x.disabled = true; if (x.dataset.i === "0") x.classList.add("ok"); }); const ok = b.dataset.i === "0"; if (!ok) b.classList.add("no"); exp(ok, q.e); };
  pasapas(q, z, () => (aide = true));
 } else if (q.t === "saisie" || q.t === "cmd") {
  const cmd = q.t === "cmd", k = typ(q);
  r.innerHTML = `<form class="${cmd ? "term" : "sai"}">${cmd ? `<label class="inv" for="sa">${esc(q.p)}</label>` : ""}<input id="sa" aria-label="Ta réponse" ${attr(cmd ? "" : k)} placeholder="${cmd ? "" : PH[k] || ""}"><button class="pri">Valider</button></form>`;
  $("form", r).onsubmit = (e) => { e.preventDefault(); const i = $("#sa"); if (!i.value.trim() || i.disabled) return; i.disabled = true; $("button", r).remove(); const ok = cmd ? CISCO.accord(i.value, q.r) : CALC.juste(i.value, q.r, k); i.classList.add(ok ? "good" : "bad"); exp(ok, (ok ? "" : `Bonne réponse : ${q.r[0]}\n`) + q.e, ok ? "" : fautes(i.value, q)); };
  pasapas(q, z, () => (aide = true));
 } else if (q.t === "erreur") {
  r.innerHTML = `<div class="code lignes">${q.l.map((x, i) => `<button data-l="${i}">${esc(x)}</button>`).join("")}</div>`;
  r.onclick = (e) => { const b = e.target.closest("[data-l]"); if (!b || b.disabled) return; const ok = +b.dataset.l === q.n; $$("[data-l]", r).forEach((x) => (x.disabled = true)); $(`[data-l="${q.n}"]`, r).classList.add("ok"); if (!ok) b.classList.add("no"); if (!ok || !q.c) return exp(ok, (ok || !q.c ? "" : `Correction : ${q.c[0]}. `) + q.e);
   const d = document.createElement("div"); d.innerHTML = `<p class="out">Trouvé. Tape la bonne commande.</p><form class="term"><input id="sa" aria-label="Commande corrigée" ${attr("")}><button class="pri">Valider</button></form>`; r.append(d); $("form", d).onsubmit = (v) => { v.preventDefault(); const i = $("#sa"); if (!i.value.trim()) return; i.disabled = true; $("button", d).remove(); const k = CISCO.accord(i.value, q.c); i.classList.add(k ? "good" : "bad"); exp(k, (k ? "" : `Bonne réponse : ${q.c[0]}\n`) + q.e, k ? "" : fautes(i.value, q)); }; };
 } else if (q.t === "ordre") {
  const o = mel(q.o.map((_, i) => i)), p = []; let clos = false;
  const d = () => { r.innerHTML = `<div class="opts">${q.o.map((_, i) => `<button class="slot ${i < p.length ? "f" : ""}" data-r="${i}" ${i < p.length && !clos ? "" : "disabled"}><b>${i + 1}</b>${i < p.length ? esc(q.o[p[i]]) : ""}</button>`).join("")}</div>${clos ? "" : `<p class="aid">${p.length < o.length ? "Touche les étapes dans l’ordre :" : "Vérifie ton ordre. Touche une étape pour la retirer."}</p>`}<div class="opts">${o.filter((i) => !p.includes(i)).map((i) => `<button data-p="${i}">${esc(q.o[i])}</button>`).join("")}${p.length === o.length && !clos ? '<button class="pri c" data-v>Vérifier</button>' : ""}</div>`; };
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b || clos || b.disabled) return; if (b.dataset.p) p.push(+b.dataset.p); else if (b.dataset.r) p.splice(+b.dataset.r, 1); else { clos = true; d(); const ok = p.every((x, i) => x === i); $$(".slot", r).forEach((s, i) => s.classList.add(p[i] === i ? "good" : "bad")); exp(ok, (ok ? "" : "Bon ordre : " + q.o.join(" → ") + ". ") + q.e); return; } d(); }; d();
 } else if (q.t === "relie") {
  let a = null, f = 0, n = 0; const rates = new Set(), G = mel(q.p.map((x, i) => i)), D = mel(G);
  r.innerHTML = `<p class="aid">Touche une case à gauche, puis sa partenaire à droite.</p><div class="duo"><div>${G.map((i) => `<button data-g="${i}">${esc(q.p[i][0])}</button>`).join("")}</div><div>${D.map((i) => `<button data-d="${i}">${esc(q.p[i][1])}</button>`).join("")}</div></div>`;
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; if (b.dataset.g) { $$(".sel", r).forEach((x) => x.classList.remove("sel")); a = b; b.classList.add("sel"); return; } if (!a) return; if (a.dataset.g === b.dataset.d) { const k = rates.has(b.dataset.d) ? "bad" : "good"; [a, b].forEach((x) => { x.className = k; x.disabled = true; }); n++; a = null; if (n === q.p.length) exp(f === 0, (f ? `${pl(f, "mauvais essai")}. En rouge : les paires à revoir. ` : "") + q.e); } else { f++; rates.add(a.dataset.g); b.classList.add("bad"); setTimeout(() => b.classList.remove("bad"), 600); } };
 } else if (q.t === "tri") {
  const l = mel(q.i); let i = 0; const f = [], rep = [];
  const d = () => { r.innerHTML = `<div class="big">${esc(l[i][0])}</div><div class="row">${q.c.map((c, k) => `<button class="bac" data-k="${k}">${esc(c)}</button>`).join("")}</div><p class="mut">${i + 1} sur ${l.length}</p>`; };
  r.onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b || i >= l.length) return; rep.push(+b.dataset.k); f.push(+b.dataset.k === l[i][1]); i++; if (i < l.length) return d(); r.innerHTML = `<div class="opts">${l.map((x, k) => `<div class="slot f ${f[k] ? "good" : "bad"}"><span>${esc(x[0])} : <strong>${esc(q.c[x[1]])}</strong>${f[k] ? "" : `<small>Ta réponse : ${esc(q.c[rep[k]])}</small>`}</span></div>`).join("")}</div>`; exp(f.every(Boolean), q.e); }; d();
 } else if (q.t === "carte") {
  r.innerHTML = `<button class="flip">Dis la réponse à voix haute, puis touche la carte</button>`;
  $(".flip", r).onclick = () => { r.innerHTML = `<div class="flip r">${esc(q.r)}</div><div class="row"><button data-n>À revoir</button><button class="pri" data-o>Je savais</button></div>`; $("[data-n]", r).onclick = () => { note(q, false); if (!q.plus) return fini(false, q); $(".row", r).remove(); const d = document.createElement("div"); d.innerHTML = `${theorie(q)}<button class="pri full" data-s>Continuer</button>`; r.append(d); const b = $("[data-s]", d); b.onclick = () => fini(false, q); b.focus({ preventScroll: true }); d.scrollIntoView({ block: "start" }); }; $("[data-o]", r).onclick = () => { note(q, true); fini(true, q); }; };
 } else if (q.t === "term") {
  r.innerHTML = '<div class="ec lab"></div><button class="pri full" data-f>J’ai fini</button>'; const T = CISCO.ecran($(".ec", r), q.ty, q.buts, q.prep);
  $("[data-f]", r).onclick = () => { const s = T.score(); $("[data-f]", r).remove(); $$("input,.touches button", r).forEach((x) => (x.disabled = true)); q.part = s / q.buts.length; exp(s === q.buts.length, s === q.buts.length ? "Tous les objectifs sont remplis." : "Il manquait : " + q.buts.filter((b) => !b[1](T.A.c)).map((b) => `${b[0]} (${b[2]})`).join(" ; ") + "."); };
 } else {
  r.innerHTML = `<textarea id="rep" aria-label="Ta réponse" placeholder="Explique avec tes mots, comme à l’examen"></textarea><div class="row"><button class="pri" data-c>Comparer</button></div>`;
  $("[data-c]", r).onclick = () => corriger(r, q, $("#rep", r).value, (x) => { const ok = x >= .6; q.part = x; note(q, ok); fini(ok, q); });
 }
}
function corriger(r, q, txt, fini) {
 r.innerHTML = `<div class="exp"><b>Ta réponse</b><p>${txt.trim() ? esc(txt) : "Rien d’écrit. Si tu l’as dite à voix haute, compare quand même."}</p></div><div class="exp o"><b>Une bonne réponse</b><p>${esc(q.m)}</p></div><h3 class="esp">Coche ce que tu avais dit</h3>${q.idees.map((k, i) => `<label class="k"><input type="checkbox" id="k${i}">${esc(k)}</label>`).join("")}<div class="row"><button class="pri" data-f>Valider</button></div>`;
 $("[data-f]", r).onclick = () => fini($$("input:checked", r).length / q.idees.length);
}
const liste = (l) => `<div class="list">${l.map((q) => `<div>${q.pre ? `<pre class="code">${esc(q.pre)}</pre>` : ""}<b>${esc(q.q)}</b>${q.faux || ""}${q.faux ? "Bonne réponse : " : ""}${esc(bonneRep(q))}${q.e ? `<p class="mut">${esc(q.e)}</p>` : ""}${q.plus ? `<details><summary>Pour mieux comprendre</summary>${q.plus.map((x) => `<p>${esc(x)}</p>`).join("")}</details>` : ""}</div>`).join("")}</div>`;

// ---------- séries de questions ----------
function serieQ(l, titre, retour, on, c, sec) {
 if (!l.length) { aff(`<div class="w"><h1 class="esp">Rien à trier</h1><p>Aucune question ici pour le moment. Reviens demain, ou lance un défi.</p><div class="row"><a class="btn pri" href="#defi">Défi rapide</a><a class="btn" href="#accueil">Centre de tri</a></div></div>`, on, c); return; }
 let i = 0, pts = 0, suite = 0, best = 0; const rate = [], fin = sec ? Date.now() + sec * 1000 : 0;
 aff(`<div class="w"><div class="meta"><span id="ti"></span><span id="ho"></span></div><div class="bar"><i id="ba" style="width:0"></i></div><p id="co" class="combo" aria-live="polite"></p><div id="zq"></div><button class="quit" id="qt">Arrêter ici</button></div>`, on, c);
 const bilan = () => {
  const reste = sec && i >= l.length ? Math.floor((fin - Date.now()) / 1000) : 0;
  if (stop) { stop(); stop = null; } const rec = sec && pts > (S.recs[sec / 60] || 0); if (rec) { S.recs[sec / 60] = pts; S.rec = Math.max(S.rec, pts); sauve(); }
  aff(`<div class="w"><p class="score">${sec ? pts : `${i - rate.length}/${i}`}</p><h2 class="s0">${sec ? (rec ? `Nouveau record en ${sec / 60} minutes !` : "points") : rate.length ? "Quelques plis à reprendre" : "Sans faute !"}</h2>${sec ? `<p>${i - rate.length} bonnes réponses sur ${i}. Meilleure série : ${best}.${reste > 0 ? ` Tout est trié, il te restait ${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, "0")}.` : ""}</p>` : ""}${rate.length ? `<h3>À revoir</h3>${liste(rate)}` : ""}<div class="row">${rate.length ? '<button class="pri" id="enc">Refaire celles-là</button>' : ""}<a class="btn" href="#${retour}" id="ret">Terminer</a></div></div>`, on, c);
  if (rate.length) $("#enc").onclick = () => serieQ(mel(rate.map(cle)), "On reprend", retour, on, c);
  $("#ret").onclick = (e) => { if (location.hash === "#" + retour) { e.preventDefault(); route(); } };
 };
 const suiv = () => {
  if (i >= l.length || (sec && Date.now() > fin)) return bilan(); const q = l[i]; $("#ti").textContent = (sec ? `${i + 1} sur ${l.length}` : titre) + (q.th ? " · " + (sec ? q.th.court || q.th.nom : q.th.nom) : ""); if (!sec) { $("#ho").textContent = `${i + 1} sur ${l.length}`; $("#ba").style.width = 100 * i / l.length + "%"; }
  $("#co").textContent = sec && suite > 1 ? `Série de ${suite} : +${10 + Math.min(suite, 5) * 2} points` : "";
  poser($("#zq"), q, (ok, x) => { i++; if (ok) { pts += 10 + Math.min(suite, 5) * 2; suite++; best = Math.max(best, suite); } else { suite = 0; rate.push(x); } scrollTo(0, 0); suiv(); });
 };
 $("#qt").onclick = () => i ? bilan() : (location.hash === "#" + retour ? route() : (location.hash = retour));
 if (sec) { const h = setInterval(() => { const r = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); $("#ho").textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")} · ${pts} pts`; $("#ba").style.width = 100 * r / sec + "%"; }, 250); stop = () => clearInterval(h); }
 suiv();
}
const vus = () => TOUT.filter((q) => S.vu.includes(q.th.id));
const DUREES = [2, 3, 5, 10, 15, 20, 0]; // 0 : sans chrono
// Questions d'un défi : toutes celles des chapitres choisis (80 au plus, 20 sans chrono), et 10 de plus au maximum en 20 minutes.
const pourDefi = (pool, mn) => {
 const l = choisir(pool, mn ? 80 : 20); if (mn !== 20) return l;
 const autres = mel(pool.filter((q) => !l.includes(q))).slice(0, 10), ca = pool.filter((q) => q.t === "calc"); // un calcul revient avec d'autres valeurs
 const encore = ca.length > 3 ? [...mel(ca), ...mel(ca), ...mel(ca)] : mel(pool).slice(0, Math.ceil(pool.length / 2));
 return [...l, ...autres, ...encore.slice(0, 10 - autres.length)];
};
function defi() {
 // Les chapitres du dernier défi restent choisis ; au tout premier, ce sont les chapitres vus.
 const garde = (Array.isArray(S.ch) ? S.ch : []).filter((i) => TH[i]), ch = new Set(garde.length ? garde : S.vu.length ? S.vu : ["modeles"]); let mn = DUREES.includes(S.mn) ? S.mn : 3;
 aff(`${tete("Défi rapide", "Trie le plus de courrier possible avant le départ du camion. Chaque bonne réponse d’affilée rapporte plus.")}<div class="w"><h2>Combien de temps ?</h2><div class="chips" id="mn">${DUREES.map((n) => `<button data-n="${n}" aria-pressed="${n === mn}">${n ? `${n} minutes` : "Sans chrono"}</button>`).join("")}</div><p class="mut" id="mt" aria-live="polite"></p><h2>Quels chapitres ?</h2><div class="chips" id="ch">${DATA.map((t) => `<button data-t="${t.id}" aria-pressed="${ch.has(t.id)}">${t.court || t.nom}</button>`).join("")}</div><button class="full" id="tt"></button><button class="pri full" id="go">C’est parti</button><p class="mut">Les questions ratées reviennent plus souvent. La question en cours peut toujours être terminée.</p></div>`, "defi");
 const pool = () => TOUT.filter((q) => ch.has(q.th.id) && q.t !== "expl"), dit = () => ($("#mt").textContent = mn ? `${pourDefi(pool(), mn).length} questions. Le défi s’arrête quand elles sont faites, ou à la fin du temps. Record : ${S.recs[mn] || 0} points.` : `${pourDefi(pool(), 0).length} questions, à ton rythme.`);
 const maj = () => { $$("#ch button").forEach((x) => x.setAttribute("aria-pressed", ch.has(x.dataset.t))); $("#tt").textContent = ch.size === DATA.length ? "Tout désélectionner" : "Tout sélectionner"; $("#go").disabled = !ch.size; S.ch = [...ch]; sauve(); dit(); }; maj();
 $("#mn").onclick = (e) => { const b = e.target.closest("button"); if (b) { mn = S.mn = +b.dataset.n; sauve(); dit(); $$("#mn button").forEach((x) => x.setAttribute("aria-pressed", x === b)); } };
 $("#ch").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; ch.has(b.dataset.t) ? ch.delete(b.dataset.t) : ch.add(b.dataset.t); maj(); };
 $("#tt").onclick = () => { const plein = ch.size === DATA.length; ch.clear(); if (!plein) DATA.forEach((t) => ch.add(t.id)); maj(); };
 $("#go").onclick = () => serieQ(pourDefi(pool(), mn), "Défi", "defi", "defi", null, mn * 60);
}
function enquete(t) {
 const E = t.enq; let i = 0, un = 0; voir(t);
 const vue = () => {
  const s = E.et[i]; let premier = true;
  aff(`<div class="case"><div class="w"><h1>${esc(E.titre)}</h1><p>${i ? "" : `<b>Ton rôle : ${esc(E.role.toLowerCase())}.</b> ${esc(E.intro)}`}</p></div></div><div class="w"><div class="meta"><span>Étape ${i + 1} sur ${E.et.length}</span><a href="#guichet-${t.id}">Quitter</a></div><p class="sit">${esc(s.s)}</p><p class="q">${esc(s.q)}</p><div class="opts">${mel(s.o.map((x, k) => [x, k])).map(([x, k]) => `<button data-k="${k}">${esc(x[0])}</button>`).join("")}</div><div id="co" aria-live="polite"></div></div>`, "accueil", t.c);
  $(".opts").onclick = (e) => {
   const b = e.target.closest("button"); if (!b || b.disabled) return; const o = s.o[+b.dataset.k]; b.classList.add(o[1] ? "ok" : "no"); b.disabled = true;
   if (o[1]) { un += premier; $$(".opts button").forEach((x) => (x.disabled = true)); } premier = false;
   $("#co").innerHTML = `<div class="exp ${o[1] ? "o" : "n"}"><b>${o[1] ? "Bonne piste" : "Impasse"}</b><p>${esc(o[2])}${o[1] ? "" : " Essaie autre chose."}</p></div>${o[1] ? `<button class="pri full" id="su">${i < E.et.length - 1 ? "Continuer" : "Conclure"}</button>` : ""}`; const n = $("#su"); if (n) { n.onclick = () => { i++; i < E.et.length ? vue() : fin(); }; n.focus({ preventScroll: true }); } $("#co").scrollIntoView({ block: "nearest" });
  };
 };
 const fin = () => { compte(); S.enq[t.id] = Math.max(S.enq[t.id] || 0, un, 1); sauve(); aff(`<div class="case"><div class="w"><h1>Affaire classée</h1><p>${esc(E.fin)}</p></div></div><div class="w"><p class="score">${un}/${E.et.length}</p><h2 class="s0">du premier coup</h2><div class="row"><a class="btn pri" href="#entrainement-${t.id}">S’entraîner</a><a class="btn" href="#guichet-${t.id}">Retour au guichet</a></div></div>`, "accueil", t.c); };
 vue();
}
function labo(n) {
 if (!LABS[n]) return aff(`${tete("Les labos", "Rien à réciter : tu touches, ça bouge, tu comprends.")}<div class="w list esp">${Object.entries(LABS).map(([k, l]) => `<a href="#labo-${k}"><b>${l.nom}</b>${TH[l.theme].nom}</a>`).join("")}</div>`, "labo");
 const l = LABS[n], t = TH[l.theme]; aff(`${tete(l.nom, l.txt, '<a href="#labo">← Labos</a>')}<div class="w"><div class="lab"></div><a class="btn full" href="#guichet-${t.id}">Voir le chapitre : ${t.nom}</a></div>`, "labo", t.c); l.monter($(".lab"));
}

// ---------- examen blanc ----------
const FORM = { mixte: ["Mélange", "8 questions courtes, 4 calculs, 2 questions ouvertes", 25], qcm: ["QCM", "20 questions à choix", 20], ouvert: ["Questions ouvertes", "5 questions à rédiger", 30] };
function examen() {
 let f = "mixte";
 aff(`${tete("Examen blanc", "Pas d’aide, pas de correction avant la fin. Une note sur 20.")}<div class="w"><h2>L’écrit</h2><p>Le format de ton examen n’est pas encore connu. Entraîne-toi donc aux trois.</p><div class="opts" id="fo">${Object.entries(FORM).map(([k, x]) => `<button class="fo" data-f="${k}" aria-pressed="${k === f}"><b>${x[0]}</b>${x[1]}, environ ${x[2]} minutes</button>`).join("")}</div><div class="row"><button class="pri" id="e2">Toute la matière</button><button id="e1" ${S.vu.length < 4 ? "disabled" : ""}>Chapitres déjà vus</button></div>${S.vu.length < 4 ? '<p class="mut">« Chapitres déjà vus » s’ouvre à partir de 4 chapitres.</p>' : ""}
 <h2>L’oral</h2><p>Un exercice à configurer, puis les questions du prof.</p><a class="btn full" href="#oral">Préparer la défense orale</a>
 ${S.ex.length ? `<h2>Tes résultats</h2><div class="list">${S.ex.slice(-8).reverse().map((x) => `<div><b>${esc(x[1])}/20</b>${esc(x[2] || "")}, ${esc(new Date(x[0] + "T12:00").toLocaleDateString("fr-BE", { day: "numeric", month: "long" }))}</div>`).join("")}</div>` : ""}<p class="mut">Questions inventées à partir du programme Netacad, pas de vraies questions du prof.</p></div>`, "examen");
 $("#fo").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; f = b.dataset.f; $$("#fo button").forEach((x) => x.setAttribute("aria-pressed", x === b)); };
 // Pioche en variant les chapitres.
 const pioche = (l, n) => { const o = [], c = {}; const m = mel(l); while (o.length < n && m.length) { const min = Math.min(...m.map((q) => c[q.th.id] || 0)), k = m.findIndex((q) => (c[q.th.id] || 0) === min), q = m.splice(k, 1)[0]; c[q.th.id] = (c[q.th.id] || 0) + 1; o.push(q); } return o; };
 const go = (l) => {
  const de = (...t) => l.filter((q) => t.includes(q.t)); let q;
  if (f === "qcm") q = pioche(de("qcm"), 20).map((x) => [x, 1]); else if (f === "ouvert") q = pioche(de("expl"), 5).map((x) => [x, 4]);
  else { const ca = pioche(de("calc"), 4), co = pioche(de("qcm", "saisie", "cmd"), 12 - ca.length); q = [...co.map((x) => [x, ca.length === 4 ? 1 : 14 / 12]), ...ca.map((x) => [x, ca.length === 4 ? 1.5 : 14 / 12]), ...pioche(de("expl"), 2).map((x) => [x, 3])]; }
  passer(q, FORM[f][0]);
 };
 $("#e1").onclick = () => go(vus()); $("#e2").onclick = () => go(TOUT);
}
function passer(liste0, nom) {
 const L = liste0.map(([q, p]) => { const x = tirer(q); return { q: x, p, rep: "", ord: x.o ? mel(x.o.map((_, i) => i)) : null }; }), deb = Date.now(), max = L.reduce((s, x) => s + x.p, 0); let i = 0, sur = false;
 const ecr = () => {
  const x = L[i], q = x.q, ty = q.t; sur = false;
  aff(`<div class="w"><div class="meta"><span>Question ${i + 1} sur ${L.length} · ${q.th.nom}</span><span id="ho"></span></div><div class="bar"><i style="width:${100 * i / L.length}%"></i></div>${avant(q)}${ty === "qcm" ? `<div class="opts">${x.ord.map((k) => `<button class="ch" data-i="${k}" aria-pressed="${x.rep === k}">${esc(q.o[k])}</button>`).join("")}</div>` : ty === "expl" ? '<textarea id="rep" class="gr" aria-label="Ta réponse"></textarea>' : `<div class="${ty === "cmd" ? "term" : "sai"}">${ty === "cmd" ? `<label class="inv" for="rep">${esc(q.p)}</label>` : ""}<input id="rep" aria-label="Ta réponse" ${attr(ty === "cmd" ? "" : typ(q))}></div>`}<div class="row">${i ? '<button id="av">Précédente</button>' : ""}<button class="pri" id="ap">${i < L.length - 1 ? "Suivante" : "Rendre ma copie"}</button></div><p class="out" id="ms" aria-live="polite"></p></div>`, "examen");
  const a = $("#rep"); if (a) { a.value = x.rep; a.oninput = () => (x.rep = a.value); } if (ty === "qcm") $(".opts").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; x.rep = +b.dataset.i; $$(".opts button").forEach((y) => y.setAttribute("aria-pressed", y === b)); };
  const ti = () => { $("#ho").textContent = `${Math.floor((Date.now() - deb) / 60000)} min`; }; ti(); const h = setInterval(ti, 5000); stop = () => clearInterval(h); if (i) $("#av").onclick = () => { i--; ecr(); };
  $("#ap").onclick = () => { if (i < L.length - 1) { i++; return ecr(); } const v = L.filter((y) => y.rep === "").length; if (v && !sur) { sur = true; $("#ms").textContent = `${v > 1 ? `${v} questions sont vides` : "1 question est vide"}. Touche encore pour rendre quand même.`; return; } corr(0); };
 };
 const ouv = L.filter((x) => x.q.t === "expl");
 const corr = (n) => {
  if (n < ouv.length) { const x = ouv[n]; aff(`<div class="w"><div class="meta"><span>Tu corriges : question ouverte ${n + 1} sur ${ouv.length}</span></div><p class="q">${esc(x.q.q)}</p><div id="co"></div></div>`, "examen"); corriger($("#co"), x.q, x.rep, (v) => { x.v = v; note(x.q, v >= .6); corr(n + 1); }); return; }
  L.forEach((x) => { if (x.q.t === "expl") return; x.v = x.q.t === "qcm" ? +(x.rep === 0) : +(String(x.rep).trim() !== "" && (x.q.t === "cmd" ? CISCO.accord(x.rep, x.q.r) : CALC.juste(x.rep, x.q.r, typ(x.q)))); note(cle(x.q), x.v === 1); });
  const s = Math.round(L.reduce((t, x) => t + x.v * x.p, 0) / max * 40) / 2, f = L.filter((x) => x.v < .6); S.ex.push([jour(), String(s).replace(".", ","), nom]); sauve();
  aff(`<div class="w"><p class="score">${String(s).replace(".", ",")}/20</p><h2 class="s0">${s >= 16 ? "Tu es prêt" : s >= 12 ? "Solide, encore une tournée" : "On sait maintenant quoi retravailler"}</h2><p>${ouv.length ? "Les questions ouvertes comptent selon tes propres coches. " : ""}Temps : ${Math.max(1, Math.round((Date.now() - deb) / 60000))} min.</p>${f.length ? `<h3>À revoir</h3><div class="list">${f.map((x) => `<div>${x.q.pre ? `<pre class="code">${esc(x.q.pre)}</pre>` : ""}<b>${esc(x.q.q)}</b>${/saisie|cmd/.test(x.q.t) && String(x.rep).trim() ? fautes(x.rep, x.q) : `<p class="mut">Ta réponse : ${esc(x.q.t === "qcm" ? (x.rep === "" ? "aucune" : x.q.o[x.rep]) : x.rep || "aucune")}</p>`}Bonne réponse : ${esc(bonneRep(x.q))}${x.q.e ? `<p class="mut">${esc(x.q.e)}</p>` : ""}</div>`).join("")}</div>` : ""}<div class="row"><a class="btn pri" href="#carnet">Mes points faibles</a><a class="btn" href="#accueil">Centre de tri</a></div></div>`, "examen");
 };
 ecr();
}

// ---------- défense orale ----------
function oral(id) {
 const o = ORAL.find((x) => x.id === id);
 if (!o) return aff(`${tete("Défense orale", "Tu configures, puis tu expliques. Parle vraiment à voix haute : c’est ça qu’on évalue.", '<a href="#examen">← Examen</a>')}<div class="w list esp">${ORAL.map((x) => `<a href="#oral-${x.id}"><b>${x.nom}</b>${esc(x.txt)}${S.or[x.id] ? `<br><strong>Meilleur : ${esc(S.or[x.id])}/20</strong>` : ""}</a>`).join("")}<h2>Pendant la défense</h2><ul class="pts"><li>Annonce ce que tu vas faire avant de taper.</li><li>Pour chaque commande, dis à quoi elle sert.</li><li>Montre une preuve : show, puis ping.</li><li>Si tu te trompes, dis-le, et explique comment tu cherches.</li></ul><p class="mut">Ces sujets sont inventés. Refais aussi les labos de ton cours.</p></div>`, "examen");
 aff(`${tete(o.nom, esc(o.txt), '<a href="#oral">← Sujets</a>')}<div class="w">${topo(o.topo)}<button class="pri full" id="go">Commencer (${o.et.length} étapes)</button><h2>À refaire dans Packet Tracer</h2><ol class="pts">${o.pt.map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>`, "examen");
 $("#go").onclick = () => {
  let i = 0, tot = 0; const rate = [];
  const suiv = () => {
   if (i === o.et.length) { const s = Math.round(tot / i * 40) / 2; S.or[o.id] = Math.max(S.or[o.id] || 0, s); sauve(); aff(`<div class="w"><p class="score">${String(s).replace(".", ",")}/20</p><h2 class="s0">${s >= 16 ? "Belle défense" : s >= 12 ? "Ça se tient, continue" : "Refais-le demain"}</h2>${rate.length ? `<h3>À revoir</h3><ul class="pts">${rate.map((q) => `<li>${esc(q.q)}</li>`).join("")}</ul>` : ""}<p>Maintenant, refais-le dans Packet Tracer sans regarder.</p><div class="row"><a class="btn pri" href="#oral">Autres sujets</a><a class="btn" href="#accueil">Centre de tri</a></div></div>`, "examen"); return; }
   aff(`<div class="w"><div class="meta"><span>${esc(o.nom)}</span><span>${i + 1} sur ${o.et.length}</span></div><div class="bar"><i style="width:${100 * i / o.et.length}%"></i></div><details class="rap"><summary>Énoncé et schéma</summary><p>${esc(o.txt)}</p>${topo(o.topo)}</details><div id="zq"></div></div>`, "examen");
   const e = o.et[i], q = { ...e, kk: e.k, k: "", src: { k: "" } }; poser($("#zq"), q, (ok, x) => { tot += q.part !== undefined ? q.part : +ok; if (!ok) rate.push(x); i++; suiv(); });
  }; suiv();
 };
}

// ---------- carnet ----------
function carnet() {
 const f = faibles();
 aff(`${tete("Ton carnet", "Ce qui coince encore, et ce qu’il faut relire avant d’entrer dans la salle.")}<div class="w"><h2>Points faibles</h2>${f.length ? `<button class="pri full" id="tr">Retravailler ${pl(Math.min(f.length, 15), "question")}</button><div class="list esp">${f.slice(0, 15).map((q) => `<div><b>${esc(q.q)}</b>${q.th.nom} · ratée ${S.b[q.k].e} fois</div>`).join("")}</div>` : `<p>Rien pour l’instant. Les questions ratées arriveront ici.</p>`}
 <h2>Les 12 pièges</h2><div class="list">${DATA.map((t) => `<a href="#guichet-${t.id}"><b>${t.nom}</b>${esc(t.piege)}</a>`).join("")}</div>
 <h2>Fiches</h2><details class="rap"><summary>Commandes Cisco</summary>${CISCO.FICHE.map(([n, l]) => `<h3>${n}</h3><pre class="code">${esc(l.join("\n"))}</pre>`).join("")}</details><details class="rap"><summary>Masques de /24 à /30</summary><table class="kv"><tr><th>Préfixe</th><td>Masque</td><td>Pas</td><td>Hôtes</td></tr>${[24, 25, 26, 27, 28, 29, 30].map((p) => `<tr><th>/${p}</th><td>.${CALC.msk(p) & 255}</td><td>${2 ** (32 - p)}</td><td>${2 ** (32 - p) - 2}</td></tr>`).join("")}</table></details>
 <h2>Ma date d’examen</h2><p>Elle sert au compte à rebours et au rythme des révisions. Elle reste sur cet appareil.</p><input type="date" id="dt" aria-label="Date de l’examen" value="${EXAM || ""}">
 <h2>Ma progression</h2><p>Elle reste dans ce navigateur. Pour la passer sur un autre appareil, copie ce code et colle-le là-bas.</p><textarea id="code" aria-label="Code de progression" spellcheck="false"></textarea><div class="row"><button id="cp">Copier</button><button id="im">Charger le code collé</button></div><p id="ms" class="out" aria-live="polite"></p><button id="rz">Tout effacer</button><p class="mut esp">Version ${VERSION} du jeu</p></div>`, "carnet");
 if ($("#tr")) $("#tr").onclick = () => serieQ(f.slice(0, 15), "Points faibles", "carnet", "carnet");
 const c = $("#code"), m = $("#ms"), code = () => (c.value = btoa(unescape(encodeURIComponent(JSON.stringify(S))))); code();
 $("#dt").onchange = (e) => { S.perso = { ...(objet(S.perso) ? S.perso : {}), exam: e.target.value }; perso(); sauve(); code(); };
 $("#cp").onclick = async () => { try { await navigator.clipboard.writeText(c.value); m.textContent = "Code copié."; } catch (e) { c.select(); m.textContent = "Sélectionné : copie-le à la main."; } };
 c.onfocus = () => c.select();
 $("#im").onclick = () => { let x = null; try { x = JSON.parse(decodeURIComponent(escape(atob(c.value.replace(/\s/g, ""))))); } catch (e) { x = null; } if (!bon(x)) return (m.textContent = "Ce code n’est pas valide. Ta progression n’a pas bougé."); // Un code « planning » ne touche pas à la progression.
  if (x.seul) S.perso = x.perso; else S = bon(x); perso(); sauve(); carnet(); $("#ms").textContent = x.seul ? "Planning chargé. Ta progression n’a pas bougé." : "Progression chargée."; };
 let sur = false; $("#rz").onclick = (e) => { if (!sur) { sur = true; e.target.textContent = "Toucher encore pour tout effacer"; return; } S = { ...neuf(), perso: S.perso }; sauve(); carnet(); };
}
function route() {
 const h = decodeURIComponent(location.hash.slice(1)) || "accueil", k = h.indexOf("-"), a = k < 0 ? h : h.slice(0, k), b = k < 0 ? "" : h.slice(k + 1), t = TH[b];
 const s = (l, n) => { voir(t); serieQ(l, n, "guichet-" + t.id, "accueil", t.c); }, de = (x) => t.q.filter((q) => q.t === x);
 if (t) { if (a === "guichet") return guichet(t); if (a === "enquete") return enquete(t); if (a === "entrainement") return s(choisir(t.q, 10), "Entraînement"); if (a === "cartes") return s(mel(de("carte")), "Cartes"); if (a === "calculs") return s(mel([...de("calc"), ...de("calc")]).slice(0, 10), "Calculs"); if (a === "commandes") return s(mel(de("cmd")), "Commandes"); }
 if (a === "revision") return serieQ(choisir(enRetard(), 15), "Courrier du jour", "accueil", "accueil");
 if (a === "defi") return defi(); if (a === "labo") return labo(b); if (a === "examen") return examen(); if (a === "oral") return oral(b); if (a === "carnet") return carnet(); accueil();
}
app.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) location.hash = b.dataset.go; });
addEventListener("hashchange", route); route();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
