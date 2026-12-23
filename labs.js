// Six labos à manipuler. Chaque labo : nom, theme, consigne, monter(element).
const LABS = {};
const rnd = (n) => Math.floor(Math.random() * n);

// ---------- terminal ----------
const saveOk = ["Sauvegarder la configuration", (c) => !!c.sauve, "Reviens à R1# avec end, puis : copy running-config startup-config"];
const ipOk = (n, i, m) => (c) => c.ifs[n].ip === i && c.ifs[n].m === m;
const MISSIONS = {
 base: { nom: "Routeur neuf", type: "R", buts: [["Nommer le routeur R1", (c) => c.nom === "R1", "enable, configure terminal, puis : hostname R1"], ["Protéger le mode privilégié avec class", (c) => c.secret === "class", "En (config)# : enable secret class"], ["Masquer les mots de passe", (c) => c.enc, "En (config)# : service password-encryption"], ["G0/0/0 : 192.168.1.1/24", ipOk("GigabitEthernet0/0/0", "192.168.1.1", "255.255.255.0"), "interface g0/0/0, puis : ip address 192.168.1.1 255.255.255.0"], ["Allumer G0/0/0", (c) => c.ifs["GigabitEthernet0/0/0"].up, "Dans l’interface : no shutdown"], saveOk] },
 switch: { nom: "Switch à distance", type: "S", buts: [["Nommer le switch S1", (c) => c.nom === "S1", "hostname S1"], ["VLAN 1 : 192.168.1.2/24", ipOk("Vlan1", "192.168.1.2", "255.255.255.0"), "interface vlan 1, puis : ip address 192.168.1.2 255.255.255.0"], ["Allumer VLAN 1", (c) => c.ifs.Vlan1.up, "Dans interface vlan 1 : no shutdown"], ["Passerelle 192.168.1.1", (c) => c.gw === "192.168.1.1", "En (config)# : ip default-gateway 192.168.1.1"], ["Console : mot de passe cisco, avec login", (c) => c.con.pw === "cisco" && c.con.login === 1, "line console 0, password cisco, puis : login"], saveOk] },
 ssh: { nom: "Passer à SSH", type: "R", prep: (c) => { c.nom = "R1"; c.secret = "class"; c.vty = { pw: "cisco", login: 1, tr: "telnet" }; }, buts: [["Domaine tri.lan", (c) => c.dom === "tri.lan", "En (config)# : ip domain-name tri.lan"], ["Créer les clés RSA", (c) => c.rsa, "En (config)# : crypto key generate rsa"], ["Utilisateur admin, mot de passe Tri2027", (c) => c.users.admin === "Tri2027", "En (config)# : username admin secret Tri2027"], ["vty : SSH seulement", (c) => c.vty.tr === "ssh", "line vty 0 4, puis : transport input ssh"], ["vty : comptes locaux", (c) => c.vty.login === 2, "Dans line vty : login local"], saveOk] }
};
LABS.terminal = { nom: "Mini-terminal Cisco", theme: "ios", txt: "Tape les vraies commandes, abréviations comprises. Le simulateur est simplifié : il t’entraîne aux commandes, puis refais l’exercice dans Packet Tracer.",
 monter(r) {
  let m = "base"; r.innerHTML = `<div class="chips">${Object.entries(MISSIONS).map(([k, x]) => `<button data-m="${k}" aria-pressed="${k === m}">${x.nom}</button>`).join("")}</div><div class="ec"></div><button class="full" data-z>Recommencer</button>`;
  const d = () => CISCO.ecran(r.querySelector(".ec"), MISSIONS[m].type, MISSIONS[m].buts, MISSIONS[m].prep);
  r.querySelector(".chips").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; m = b.dataset.m; r.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", x === b)); d(); };
  r.querySelector("[data-z]").onclick = d; d();
 } };

// ---------- découpeur ----------
LABS.decoupeur = { nom: "Le découpeur d’adresses", theme: "ipv4", txt: "Déplace le curseur du masque et regarde la frontière entre le réseau et l’hôte.",
 monter(r) {
  r.innerHTML = `<label>Adresse IP<input type="text" inputmode="decimal" id="d-i" value="192.168.5.77" autocomplete="off"></label><label>Préfixe : <b id="d-pv"></b><input type="range" id="d-p" min="8" max="30" value="27"></label><div class="b32" aria-hidden="true"></div><p class="leg"><span class="r">réseau</span><span class="h">hôte</span></p><table class="kv"></table><p class="out" aria-live="polite"></p>`;
  const i = r.querySelector("#d-i"), p = r.querySelector("#d-p");
  const d = () => {
   const t = i.value.trim().replace(/,/g, "."), n = +p.value; r.querySelector("#d-pv").textContent = "/" + n;
   if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(t) || t.split(".").some((o) => +o > 255)) { r.querySelector(".out").textContent = "Écris une adresse IPv4 complète, par exemple 10.0.0.5."; return; }
   const a = CALC.nb(t), b = a.toString(2).padStart(32, "0"), N = CALC.net(a, n), D = CALC.dif(a, n), oc = Math.ceil(n / 8), pas = 256 - ((CALC.msk(n) >>> (32 - 8 * oc)) & 255);
   r.querySelector(".b32").innerHTML = [0, 1, 2, 3].map((o) => `<div>${[...b.slice(o * 8, o * 8 + 8)].map((c, k) => `<i class="${o * 8 + k < n ? "r" : "h"}">${c}</i>`).join("")}</div>`).join("");
   r.querySelector(".kv").innerHTML = [["Masque", CALC.ip(CALC.msk(n))], ["Réseau", CALC.ip(N)], ["Première", CALC.ip(N + 1)], ["Dernière", CALC.ip(D - 1)], ["Diffusion", CALC.ip(D)], ["Hôtes", (2 ** (32 - n) - 2).toLocaleString("fr-BE")]].map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("");
   r.querySelector(".out").textContent = (a === N ? "Attention : c’est l’adresse réseau. " : a === D ? "Attention : c’est l’adresse de diffusion. " : "") + `Pas de ${pas} dans le ${["1er", "2e", "3e", "4e"][oc - 1]} octet. Un bit de plus au masque coupe le réseau en deux.`;
  };
  i.oninput = p.oninput = d; d();
 } };

// ---------- VLSM ----------
LABS.vlsm = { nom: "Le plan VLSM", theme: "sousres", txt: "Choisis un besoin, puis un préfixe. Chaque bloc se pose à la première place libre qui tombe sur un multiple de sa taille.",
 monter(r) {
  const NOMS = ["Tri", "Bureaux", "Quai", "Lien"], CO = ["#c62b2b", "#1f6f8b", "#8a5a14", "#5d4a9c"]; let B, P, sel, base;
  r.innerHTML = `<p class="out" id="v-b"></p><div class="chips" id="v-n"></div><div class="chips" id="v-p">${[25, 26, 27, 28, 29, 30].map((p) => `<button data-p="${p}">/${p}</button>`).join("")}</div><div class="ruban" role="img" aria-label="Occupation des 256 adresses"></div><div class="ech"><span>.0</span><span>.64</span><span>.128</span><span>.192</span><span>.255</span></div><table class="kv" id="v-t"></table><p class="out" id="v-m" aria-live="polite"></p><div class="row"><button id="v-u">Enlever le dernier</button><button class="pri" id="v-z">Nouveau plan</button></div>`;
  const $l = (s) => r.querySelector(s), min = (n) => { let h = 2; while (2 ** h - 2 < n) h++; return 32 - h; };
  const d = (m = "") => {
   $l("#v-b").textContent = `Réseau à découper : 192.168.${base}.0/24`;
   $l("#v-n").innerHTML = B.map((n, i) => `<button data-i="${i}" aria-pressed="${sel === i}" ${P.some((x) => x.i === i) ? "disabled" : ""}>${NOMS[i]} : ${n}</button>`).join("");
   $l(".ruban").innerHTML = P.map((x) => `<i style="left:${x.d / 2.56}%;width:${x.t / 2.56}%;background:${CO[x.i]}">${x.t >= 64 || (x.t >= 32 && NOMS[x.i].length < 5) ? NOMS[x.i] : ""}</i>`).join("");
   $l("#v-t").innerHTML = P.map((x) => `<tr><th>${NOMS[x.i]}</th><td>.${x.d}/${x.p}, jusqu’à .${x.d + x.t - 1}</td></tr>`).join("");
   if (P.length === 4) { const perdu = P.some((x) => x.p !== min(B[x.i])), fin = Math.max(...P.map((x) => x.d + x.t)), ideal = B.reduce((s, n) => s + 2 ** (32 - min(n)), 0); m = !perdu && fin === ideal ? `Plan parfait : ${fin} adresses utilisées, sans trou. Il reste tout à partir de .${fin}.` : `Ça marche, mais tu occupes jusqu’à .${fin - 1}. Le meilleur plan s’arrête à .${ideal - 1} : place du plus grand au plus petit, avec le préfixe le plus juste.`; }
   $l("#v-m").textContent = m;
  };
  const neuf = () => { base = rnd(255); B = [[100, 40, 12, 2], [60, 50, 25, 2], [90, 28, 20, 2], [55, 30, 10, 2], [70, 60, 6, 2]][rnd(5)].slice(); const o = [0, 1, 2]; const x = o.map((i) => B[i]).sort(() => Math.random() - .5); B = [...x, 2]; P = []; sel = null; d("Touche d’abord un besoin."); };
  $l("#v-n").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; sel = +b.dataset.i; d(`${NOMS[sel]} : ${B[sel]} hôtes. Quel préfixe ?`); };
  $l("#v-p").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (sel === null) return d("Touche d’abord un besoin."); const p = +b.dataset.p, t = 2 ** (32 - p); if (t - 2 < B[sel]) return d(`/${p} n’offre que ${t - 2} hôtes. Il en faut ${B[sel]}.`); let a = 0; while (a + t <= 256 && P.some((x) => a < x.d + x.t && x.d < a + t)) a += t; if (a + t > 256) return d(`Plus de place pour un bloc de ${t}. Enlève un bloc et recommence par les plus grands.`); P.push({ i: sel, p, t, d: a }); sel = null; d(`Posé à .${a}.`); };
  $l("#v-u").onclick = () => { P.pop(); d(); }; $l("#v-z").onclick = neuf; neuf();
 } };

// ---------- trajet d'un paquet ----------
LABS.trajet = { nom: "Le trajet du paquet", theme: "reseau", txt: "Avant chaque saut, devine l’adresse MAC de destination. Regarde ce qui change, et ce qui ne change pas.",
 monter(r) {
  const N = [["PC", "AA", "192.168.1.10"], ["R1", "R1a", "192.168.1.1"], ["R2", "R2a", "10.0.0.2"], ["Serveur", "55", "172.16.5.20"], ["PC voisin", "BB", "192.168.1.20"]];
  const S = { loin: [{ de: "PC", vers: "R1", ms: "PC", md: "R1 (côté LAN)", ttl: 64, f: ["Serveur", "Switch"], t: "Le serveur est sur un autre réseau. ARP donne la MAC de la passerelle." }, { de: "R1", vers: "R2", ms: "R1 (côté WAN)", md: "R2 (côté WAN)", ttl: 63, f: ["Serveur", "PC"], t: "R1 a jeté l’ancienne trame, lu l’IP, réduit le TTL et refait une trame." }, { de: "R2", vers: "Serveur", ms: "R2 (côté serveur)", md: "Serveur", ttl: 62, f: ["R1 (côté LAN)", "PC"], t: "R2 est relié au réseau du serveur : cette fois, la MAC est la sienne." }], pres: [{ de: "PC", vers: "PC voisin", ms: "PC", md: "PC voisin", ttl: 64, f: ["R1 (côté LAN)", "Switch"], t: "Même réseau : on demande directement la MAC du voisin avec ARP. Aucun routeur, donc le TTL ne bouge pas." }] };
  let k = "loin", e = 0;
  r.innerHTML = `<div class="chips"><button data-k="loin" aria-pressed="true">Vers le serveur distant</button><button data-k="pres" aria-pressed="false">Vers le PC voisin</button></div><div class="ch"></div><div class="zz"></div>`;
  const d = () => {
   const L = S[k], x = L[e], chemin = k === "loin" ? ["PC", "R1", "R2", "Serveur"] : ["PC", "Switch", "PC voisin"], ipd = k === "loin" ? N[3][2] : N[4][2], pos = x ? x.de : chemin[chemin.length - 1];
   r.querySelector(".ch").innerHTML = `<div class="chem">${chemin.map((c) => `<span class="${c === pos ? "ici" : ""}">${c}</span>`).join("<b>→</b>")}</div>`;
   const z = r.querySelector(".zz");
   if (!x) { z.innerHTML = `<p class="out">Arrivé ! ${k === "loin" ? "L’IP n’a jamais changé. Les MAC ont changé trois fois, et le TTL a perdu 2." : "Une seule trame, un seul saut."}</p><button class="pri full" data-r>Recommencer</button>`; z.querySelector("[data-r]").onclick = () => { e = 0; d(); }; return; }
   const o = [x.md, ...x.f].sort(() => Math.random() - .5);
   z.innerHTML = `<table class="kv"><tr><th>IP source</th><td>${N[0][2]}</td></tr><tr><th>IP destination</th><td>${ipd}</td></tr><tr><th>TTL</th><td>${x.ttl}</td></tr><tr><th>MAC source</th><td>${x.ms}</td></tr><tr><th>MAC destination</th><td class="q-m">?</td></tr></table><p class="out" aria-live="polite">${x.de} envoie la trame. Quelle MAC de destination ?</p><div class="opts">${o.map((a) => `<button data-o="${a}">${a}</button>`).join("")}</div>`;
   z.querySelector(".opts").onclick = (v) => { const b = v.target.closest("button"); if (!b) return; const p = z.querySelector(".out"); if (b.dataset.o !== x.md) { b.classList.add("no"); p.textContent = b.dataset.o === "Switch" ? "Le switch transmet la trame, mais elle ne lui est pas adressée." : "Non : la MAC désigne seulement le prochain appareil sur cette liaison."; return; } z.querySelector(".q-m").textContent = x.md; p.textContent = x.t; z.querySelector(".opts").innerHTML = `<button class="pri" data-s style="justify-content:center">Avancer</button>`; z.querySelector("[data-s]").onclick = (w) => { w.stopPropagation(); e++; d(); }; };
  };
  r.querySelector(".chips").onclick = (v) => { const b = v.target.closest("button"); if (!b) return; k = b.dataset.k; e = 0; r.querySelectorAll("[data-k]").forEach((x) => x.setAttribute("aria-pressed", x === b)); d(); }; d();
 } };

// ---------- table MAC ----------
LABS.mac = { nom: "La mémoire du switch", theme: "ethernet", txt: "Choisis qui envoie, puis à qui. Regarde ce que le switch apprend, et par quels ports la trame sort.",
 monter(r) {
  const P = ["A", "B", "C", "D"]; let T = {}, de = null, S = [], ar = null, msg = "Table vide. Touche l’expéditeur.";
  r.innerHTML = `<div class="ports"></div><div class="row"><button data-b>Envoyer à tous (diffusion)</button><button data-z>Vider la table</button></div><p class="out" aria-live="polite"></p><table class="kv"></table>`;
  const d = () => { r.querySelector(".ports").innerHTML = P.map((p, i) => `<button data-p="${p}" class="${ar === p ? "src" : S.includes(p) ? "sort" : ""}" ${de === p ? 'aria-pressed="true"' : ""}><b>${p}</b>port ${i + 1}<em>${ar === p ? "arrivée" : S.includes(p) ? "sortie" : "–"}</em></button>`).join(""); r.querySelector(".out").textContent = msg; r.querySelector(".kv").innerHTML = "<tr><th>MAC apprise</th><td>Port</td></tr>" + (Object.keys(T).map((p) => `<tr><th>PC ${p}</th><td>${T[p]}</td></tr>`).join("") || "<tr><th>aucune</th><td>–</td></tr>"); };
  const envoi = (v) => { const neuf = !T[de]; T[de] = P.indexOf(de) + 1; ar = de; S = v && T[v] ? [v] : P.filter((p) => p !== de); msg = `${neuf ? `J’apprends : ${de} est sur le port ${T[de]}. ` : `${de} est déjà connu. `}` + (!v ? "Diffusion : je sors partout, sauf sur le port d’arrivée." : T[v] ? `${v} est connu : je sors seulement sur le port ${T[v]}.` : `${v} est inconnu : j’inonde tous les autres ports.`); de = null; d(); };
  r.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if ("z" in b.dataset) { T = {}; de = ar = null; S = []; msg = "Table vide. Touche l’expéditeur."; d(); } else if ("b" in b.dataset) { if (!de) { msg = "Touche d’abord l’expéditeur."; d(); } else envoi(null); } else if (!de) { de = b.dataset.p; ar = null; S = []; msg = `${de} envoie. À qui ? Touche un autre PC, ou la diffusion.`; d(); } else if (b.dataset.p !== de) envoi(b.dataset.p); };
  d();
 } };

// ---------- TCP ----------
LABS.tcp = { nom: "La conversation TCP", theme: "transport", txt: "Choisis le bon segment à chaque étape. Les numéros changent à chaque partie.",
 monter(r) {
  let k = "ouvre", e, L, fait;
  r.innerHTML = `<div class="chips"><button data-k="ouvre" aria-pressed="true">Ouverture</button><button data-k="perte" aria-pressed="false">Segment perdu</button><button data-k="ferme" aria-pressed="false">Fermeture</button></div><div class="seq"></div><div class="zz"></div>`;
  const prep = () => { const x = (1 + rnd(9)) * 100, y = (10 + rnd(9)) * 100, t = [500, 1000][rnd(2)];
   L = k === "ouvre" ? [["C", `SYN, séq ${x}`, [`SYN-ACK, séq ${x}`, "ACK seul"], "Le client demande à ouvrir et donne son numéro de départ."], ["S", `SYN-ACK, séq ${y}, ack ${x + 1}`, [`SYN-ACK, séq ${y}, ack ${x}`, `ACK, ack ${x + 1}`], "Le SYN compte pour 1 : le serveur attend le numéro suivant. Et il propose le sien."], ["C", `ACK, séq ${x + 1}, ack ${y + 1}`, [`ACK, séq ${x + 1}, ack ${y}`, `SYN, séq ${x + 1}`], "Le client confirme. La connexion est ouverte dans les deux sens."]]
    : k === "perte" ? [["C", `Séq 1, ${t} octets (arrive)`, [`Séq 0, ${t} octets (arrive)`], "Le premier segment contient les octets 1 à " + t + "."], ["S", `ACK ${t + 1}`, [`ACK ${t}`, "ACK 1"], `Le serveur a tout jusqu’à ${t}, il attend l’octet ${t + 1}.`], ["C", `Séq ${t + 1}, ${t} octets (PERDU)`, [`Séq ${2 * t + 1}, ${t} octets (PERDU)`], "Ce segment n’arrive jamais."], ["C", `Séq ${2 * t + 1}, ${t} octets (arrive)`, [`Séq ${t + 1}, ${t} octets (arrive)`], "Le suivant arrive, mais il y a un trou avant lui."], ["S", `ACK ${t + 1}`, [`ACK ${3 * t + 1}`, `ACK ${2 * t + 1}`], "Il manque toujours le même octet : l’accusé ne bouge pas."], ["C", `Séq ${t + 1}, ${t} octets (renvoi)`, [`Séq ${2 * t + 1}, ${t} octets (renvoi)`, "SYN, on recommence tout"], "Le client renvoie seulement le segment manquant."], ["S", `ACK ${3 * t + 1}`, [`ACK ${2 * t + 1}`, `ACK ${t + 1}`], `Le trou est bouché. Tout est là jusqu’à ${3 * t}, grâce au segment gardé en réserve.`]]
     : [["C", "FIN", ["RST-SYN", "SYN"], "Le client n’a plus rien à envoyer."], ["S", "ACK", ["SYN-ACK", "FIN seul, sans accusé"], "Le serveur confirme. Il peut encore finir d’envoyer."], ["S", "FIN", ["ACK encore une fois", "SYN"], "Le serveur a fini aussi."], ["C", "ACK", ["FIN encore une fois", "SYN-ACK"], "Les deux sens sont fermés."]]; e = 0; fait = []; d(); };
  const d = () => {
   r.querySelector(".seq").innerHTML = `<div class="tete"><b>Client</b><b>Serveur</b></div>` + fait.map((x) => `<div class="${x[0] === "C" ? "vers" : "rev"} ${/PERDU/.test(x[1]) ? "perdu" : ""}">${x[0] === "C" ? "" : "← "}${x[1]}${x[0] === "C" ? " →" : ""}</div>`).join("");
   const z = r.querySelector(".zz"), x = L[e]; const av = e ? L[e - 1][3] : "";
   if (!x) { z.innerHTML = `<p class="out" aria-live="polite">${av} Terminé !</p><button class="pri full" data-r>Rejouer avec d’autres numéros</button>`; z.querySelector("[data-r]").onclick = prep; return; }
   z.innerHTML = `<p class="out" aria-live="polite">${av} Que fait le ${x[0] === "C" ? "client" : "serveur"} ?</p><div class="opts">${[x[1], ...x[2]].sort(() => Math.random() - .5).map((o) => `<button data-o="${o}">${o}</button>`).join("")}</div>`;
   z.querySelector(".opts").onclick = (v) => { const b = v.target.closest("button"); if (!b) return; if (b.dataset.o === x[1]) { fait.push(x); e++; d(); } else { b.classList.add("no"); b.disabled = true; } };
  };
  r.querySelector(".chips").onclick = (v) => { const b = v.target.closest("button"); if (!b) return; k = b.dataset.k; r.querySelectorAll("[data-k]").forEach((x) => x.setAttribute("aria-pressed", x === b)); prep(); }; prep();
 } };
if (typeof module !== "undefined") module.exports = { LABS, MISSIONS };
