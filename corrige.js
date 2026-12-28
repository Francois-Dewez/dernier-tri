// Explique ce qui est faux dans une réponse tapée.
// Renvoie { seg: [[texte, juste ?], …] pour colorer la réponse, msg: [phrases] }.
const CORRIGE = (() => {
 const rang = (i) => (i === 0 ? "1er" : `${i + 1}e`), S = (n) => (n > 1 ? "s" : "");
 const inverse = (a, b) => a !== b && a.length === b.length && a.length > 1 && [...a].sort().join() === [...b].sort().join();
 const ecart = (nom, i, u, r) => `${rang(i)} ${nom} : tu as écrit ${u || "rien"}, il fallait ${r}${inverse(u, r) ? " (chiffres inversés)" : ""}.`;
 const court = (l, nom) => (l.length > 3 ? [...l.slice(0, 3), `Et ${l.length - 3} autre${S(l.length - 3)} ${nom}${S(l.length - 3)} à corriger.`] : l);
 // Garde les séparateurs entre les morceaux, sans les colorer en rouge.
 const morceaux = (p, bon, sep) => p.flatMap((x, i) => (i ? [[sep, true], [x, bon(x, i)]] : [[x, bon(x, i)]]));
 const pow = (n) => 2 ** n;

 // Erreurs typiques, selon l'exercice. u : réponse nettoyée, d : données de l'exercice, r : bonne réponse.
 const adresse = (u, d, r) => {
  if (!/^\d+(\.\d+){3}$/.test(u) || u.split(".").some((o) => +o > 255)) return null;
  const v = CALC.nb(u), N = CALC.net(d.n, d.p), D = CALC.dif(d.n, d.p), t = pow(32 - d.p);
  const l = [[N, "C’est l’adresse réseau"], [D, "C’est l’adresse de diffusion"], [N + 1, "C’est la première adresse utilisable"], [D - 1, "C’est la dernière adresse utilisable"], [d.n, "Tu as recopié l’adresse de la machine"]].find((x) => x[0] === v);
  if (l) return `${l[1]}, pas ce qu’on demande.`;
  if (v === CALC.net(d.n, 24) || v === CALC.dif(d.n, 24)) return `Tu as répondu comme si c’était un /24. Ici, c’est un /${d.p}.`;
  const b = CALC.nb(r) - N, k = v - b;
  if (k !== N && (k - N) % t === 0 && Math.abs(k - N) < (d.p > 24 ? 256 : 65536)) return `Ton calcul tombe dans un autre bloc que celui de la machine : le bon va de ${CALC.ip(N)} à ${CALC.ip(D)}.`;
  return null;
 };
 const INDICE = {
  reseau: adresse, reseau16: adresse, diffusion: adresse, diffusion16: adresse, premier: adresse, dernier: adresse, route: adresse,
  hotes: (u, d) => (+u === pow(d.h) ? "Tu as oublié d’enlever 2 (le réseau et la diffusion)." : +u === pow(d.h) - 1 ? "On enlève 2 adresses, pas 1 : le réseau et la diffusion." : +u === pow(d.h + 1) - 2 || +u === pow(d.h - 1) - 2 ? `Tu t’es trompé d’un bit : il y a ${d.h} bits d’hôte.` : +u === d.h ? "Tu as donné le nombre de bits d’hôte, pas le nombre d’hôtes." : null),
  besoin: (u, d) => (+u > 32 || +u < 1 ? "Un préfixe va de 1 à 32." : pow(32 - u) - 2 < d.n ? `Trop petit : un /${u} n’offre que ${Math.max(0, pow(32 - u) - 2)} hôtes, il en faut ${d.n}.` : `Un /${u} suffit, mais il gaspille : un réseau plus petit convient aussi.`),
  nbsous: (u, d) => (+u <= d.p || +u > 32 ? `Le nouveau préfixe doit être plus grand que /${d.p}.` : pow(u - d.p) < d.n ? `/${u} ne donne que ${pow(u - d.p)} sous-réseaux, il en faut ${d.n}.` : `/${u} donne ${pow(u - d.p)} sous-réseaux : c’est plus que nécessaire, donc ils sont plus petits que possible.`),
  combien: (u, d) => (+u === pow(d.b) - 2 ? "On n’enlève pas 2 ici : cela ne vaut que pour les hôtes." : +u === d.b ? "Tu as donné le nombre de bits empruntés. Il faut 2 puissance ce nombre." : +u === d.b * 2 ? `C’est 2 puissance ${d.b}, pas 2 × ${d.b}.` : null),
  ieme: (u, d, r) => (u === CALC.ip(CALC.nb(r) + d.t) ? `C’est le sous-réseau suivant. Le 1er commence à 0, donc on multiplie par ${d.i - 1}, pas par ${d.i}.` : u === CALC.ip(CALC.nb(r) - d.t) ? "C’est le sous-réseau juste avant." : null),
  vlsm: (u, d, r) => { const b = CALC.nb(r) - d.T[0] - d.T[1]; return u === CALC.ip(b) ? "C’est le début du premier bloc, celui du plus grand besoin." : u === CALC.ip(b + d.T[0]) ? "C’est le début du deuxième bloc, celui du besoin moyen." : null; },
  prefixe: (u, d, r) => `Le masque a ${r} bits à 1, pas ${u}.`,
  bin2dec: (u, d, r) => { const e = +r - +u, a = Math.abs(e); if (!a || a > 128 || a & (a - 1)) return null; return e > 0 && +r & a ? `Tu as oublié le poids ${a} dans ton addition.` : e < 0 && !(+r & a) ? `Tu as compté le poids ${a} en trop.` : null; },
  hex2dec: (u, d) => (u === d.a.toLowerCase() ? "Tu as recopié le nombre : il est en base 16, pas en base 10." : +u === parseInt(d.a[0], 16) + parseInt(d.a[1], 16) ? "Tu as oublié de multiplier le premier chiffre par 16." : null),
  dec2hex: (u, d, r) => (u === String(parseInt(r, 16)) ? "Tu as recopié le nombre en base 10." : inverse(u, r.toLowerCase()) ? "Les deux chiffres sont inversés : le quotient d’abord, le reste ensuite." : null),
  eui64: (u, d) => { const g = u.split(":"); return parseInt(g[0], 16) === d.m[0] * 256 + d.m[1] && g.length === 4 ? "Tu as oublié d’inverser le 7e bit du premier octet." : !/f?ff:?fe/.test(u) ? "Il manque FFFE au milieu de l’adresse MAC." : null; },
  sous6: (u, d) => (u.split(":")[3] === String(d.n) ? `Tu as laissé ${d.n} en décimal. En hexadécimal, il s’écrit ${d.n.toString(16)}.` : null),
  ack: (u, d, r) => (+u === r - 1 ? "C’est le dernier octet reçu. L’accusé donne le suivant, celui qu’on attend." : +u === r - d.t ? "C’est le numéro du dernier segment envoyé. Il faut y ajouter sa taille." : +u === d.t * d.n ? "Tu as compté les octets, mais oublié d’ajouter le numéro de départ." : null)
 };

 // ---------- IPv6 ----------
 const etend = (s) => {
  if (!/^[0-9a-f:]+$/.test(s) || /:::/.test(s) || (s.match(/::/g) || []).length > 1) return null;
  const c = s.split("::"), a = c[0] ? c[0].split(":") : [], b = c[1] ? c[1].split(":") : [], n = 8 - a.length - b.length;
  if (c.length === 1 ? a.length !== 8 : n < 1) return null; const g = c.length === 1 ? a : [...a, ...Array(n).fill("0"), ...b];
  return g.every((x) => /^[0-9a-f]{1,4}$/.test(x)) ? g.map((x) => parseInt(x, 16)) : null;
 };
 const hx = (n) => n.toString(16);
 const v6 = (u, r) => {
  const P = u.split(":"), R = r.split(":"), msg = [], long = !r.includes("::"), val = (x) => (/^[0-9a-f]{1,4}$/.test(x) ? parseInt(x, 16) : NaN);
  const pareil = (x, y) => x === y, seg = P.length === R.length ? morceaux(P, (x, i) => pareil(x, R[i]), ":") : [[u, false]];
  const mau = [...new Set(u.replace(/[0-9a-f:]/g, ""))]; if (mau.length) msg.push(`Caractère interdit en hexadécimal : ${mau.join(" ")} (seulement 0 à 9 et A à F).`);
  if ((u.match(/::/g) || []).length > 1) return { seg: [[u, false]], msg: [...msg, "Tu as utilisé :: deux fois. Une seule fois est permise."] };
  if (R.length === 4 || (long && R.every((x) => x.length === 4))) { // tous les groupes sont attendus
   const n = R.length;
   if (u.includes("::")) msg.push("Il reste un :: dans ta réponse : il faut écrire tous les groupes.");
   else if (P.length !== n) { msg.push(`Tu as écrit ${P.length} groupe${S(P.length)}, il en faut ${n}.`); const i = R.findIndex((x, k) => val(P[k] || "") !== val(x)); if (i >= 0 && i < P.length) msg.push(`Premier écart : ${ecart("groupe", i, P[i], R[i])}`); }
   else { const l = []; P.forEach((x, i) => { if (x === R[i]) return; l.push(n === 8 && val(x) === val(R[i]) ? `${rang(i)} groupe : ${x} a la bonne valeur, mais il faut 4 chiffres : ${R[i]}.` : ecart("groupe", i, x, R[i])); }); msg.push(...court(l, "groupe")); }
   return { seg, msg };
  }
  const U = etend(u), E = etend(r);
  if (!U) { if (!msg.length) msg.push(P.some((x) => x.length > 4) ? `Un groupe a au plus 4 chiffres : ${P.find((x) => x.length > 4)} est trop long.` : "Ton adresse ne donne pas 8 groupes : vérifie les groupes et le ::."); return { seg, msg }; }
  const l = []; U.forEach((x, i) => { if (x !== E[i]) l.push(ecart("groupe", i, hx(x), hx(E[i]))); });
  if (l.length) return { seg, msg: [...court(l, "groupe"), "(On compte les groupes dans l’adresse complète.)"] };
  const z = [...new Set(P.filter((x) => /^0[0-9a-f]+$/.test(x)))]; // même adresse, mais pas assez abrégée
  msg.push("C’est la bonne adresse, mais pas assez abrégée."); if (z.length) msg.push(`Il reste des zéros de tête : ${z.map((x) => `${x} devient ${hx(parseInt(x, 16))}`).join(", ")}.`);
  if (r.includes("::") && !u.includes("::")) msg.push("Il manque le :: à la place de la plus longue suite de zéros."); else if (!z.length) msg.push("Le :: doit remplacer toute la plus longue suite de zéros.");
  return { seg, msg };
 };

 // ---------- IPv4, nombres, binaire, hexadécimal ----------
 const ipv4 = (u, r) => {
  const P = u.split("."), R = r.split("."); if (/[^0-9.]/.test(u)) return { seg: [[u, false]], msg: ["Une adresse IPv4 ne contient que des chiffres et des points."] };
  if (P.length !== 4 || P.some((x) => x === "")) return { seg: [[u, false]], msg: [`Il faut 4 octets séparés par des points, tu en as écrit ${P.filter(Boolean).length}.`] };
  const l = []; P.forEach((x, i) => { if (+x > 255) l.push(`${rang(i)} octet : ${x} est impossible, le maximum est 255. Il fallait ${R[i]}.`); else if (x !== R[i]) l.push(+x === +R[i] ? `${rang(i)} octet : écris ${R[i]}, sans zéro devant.` : ecart("octet", i, x, R[i])); });
  return { seg: morceaux(P, (x, i) => x === R[i], "."), msg: l };
 };
 const bin = (u, r) => {
  if (/[^01]/.test(u)) return { seg: [[u, false]], msg: ["En binaire, on n’écrit que des 0 et des 1."] }; const v = parseInt(u, 2);
  if (u.length !== 8) return { seg: [[u, false]], msg: [`Tu as écrit ${u.length} bit${S(u.length)}, il en faut 8.`, v === parseInt(r, 2) ? "La valeur est bonne : ajoute les zéros devant." : `Ta réponse vaut ${v} en décimal.`] };
  const l = [...u].flatMap((c, i) => (c === r[i] ? [] : [`Poids ${pow(7 - i)} : tu as mis ${c}, il fallait ${r[i]}.`])); return { seg: [...u].map((c, i) => [c, c === r[i]]), msg: [...court(l, "bit"), `Ta réponse vaut ${v} en décimal.`] };
 };
 const hex = (u, r) => {
  const R = r.toLowerCase(); if (/[^0-9a-f]/.test(u)) return { seg: [[u.toUpperCase(), false]], msg: ["En hexadécimal, on utilise seulement 0 à 9 et A à F."] };
  if (u.length !== R.length) return { seg: [[u.toUpperCase(), false]], msg: [`Il faut ${R.length} chiffres, tu en as écrit ${u.length}.`] };
  return { seg: [...u].map((c, i) => [c.toUpperCase(), c === R[i]]), msg: [...u].flatMap((c, i) => (c === R[i] ? [] : [ecart("chiffre", i, c.toUpperCase(), r[i])])) };
 };

 // ---------- commandes ----------
 const commande = (txt, atts) => {
  const a = CISCO.mots(txt), note = (att) => { const b = CISCO.mots(att); return b.filter((_, j) => a.some((x) => CISCO.motOk(x, b, j))).length; };
  const att = [...atts].sort((x, y) => note(y) - note(x))[0], b = CISCO.mots(att), ok = a.map(() => false), msg = [];
  if (!note(att)) return { seg: [[a.join(" "), false]], msg: ["Ce n’est pas la bonne commande."] };
  if (a.length === b.length && note(att) === b.length) return { seg: morceaux(a, (x, k) => CISCO.motOk(x, b, k), " "), msg: [b[0] === "copy" ? "C’est inversé : d’abord la source, ensuite la destination." : "Les mots sont bons, mais pas dans le bon ordre."] };
  // Plus longue suite commune, pour repérer un mot oublié ou en trop.
  const L = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = CISCO.motOk(a[i], b, j) ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
  const mot = (x, y) => {
   if (/^\d+(\.\d+){3}$/.test(y)) { const u = x.replace(/,/g, "."); if (u !== x && u === y) return `« ${x} » : il faut des points, pas des virgules.`; if (u === `${y}/24` || /\/\d+$/.test(u)) return "IOS n’accepte pas le préfixe ici : il faut l’adresse, puis le masque écrit en entier."; return `« ${x} » : ${ipv4(u, y).msg.join(" ")}`; }
   if (x.toLowerCase() === y.toLowerCase()) return `« ${x} » : respecte les majuscules, il fallait ${y}.`;
   if (y.toLowerCase().startsWith(x.toLowerCase())) return `« ${x} » est trop court pour ${y}.`;
   return `« ${x} » : il fallait ${y}.`;
  };
  let i = 0, j = 0; const trouA = [], trouB = [];
  const vide = () => { while (trouA.length && trouB.length) msg.push(mot(trouA.shift(), trouB.shift())); if (trouB.length) msg.push(`Il manque : ${trouB.splice(0).join(" ")}.`); if (trouA.length) msg.push(`En trop : ${trouA.splice(0).join(" ")}.`); };
  while (i < a.length || j < b.length) { if (i < a.length && j < b.length && CISCO.motOk(a[i], b, j) && L[i][j] === 1 + L[i + 1][j + 1]) { vide(); ok[i] = true; i++; j++; } else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) trouA.push(a[i++]); else trouB.push(b[j++]); }
  vide(); return { seg: morceaux(a, (x, k) => ok[k], " "), msg };
 };

 const saisie = (txt, q, k) => {
  const u = CALC.net_(txt, k), r = q.r[0], f = { ip: ipv4, v6, v6id: v6, bin, hex }[k], x = f ? f(u, r) : { seg: [[u, false]], msg: /^\d+$/.test(u) ? [] : ["On attend seulement un nombre."] };
  const i = q.g && INDICE[q.g] && (k !== "num" || /^\d+$/.test(u)) ? INDICE[q.g](u, q.d || {}, r) : null; if (i) x.msg.unshift(i);
  return x;
 };
 return { saisie, commande };
})();
if (typeof module !== "undefined") module.exports = CORRIGE;
