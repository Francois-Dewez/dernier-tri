// Commandes Cisco : comparaison tolérante aux abréviations, et mini-terminal IOS simplifié.
const CISCO = (() => {
 const IFT = ["gigabitethernet", "fastethernet", "vlan", "loopback", "serial"];
 // « int g0/0/0 » et « interface GigabitEthernet 0/0/0 » donnent les mêmes morceaux.
 const mots = (s) => { const t = String(s).trim().replace(/\bdomain name\b/i, "domain-name").split(/\s+/).filter(Boolean), o = []; t.forEach((w, i) => { const m = /^([a-z]+)(\d[\d/]*)$/i.exec(w); if (m && i && /^int/i.test(t[i - 1]) && IFT.some((x) => x.startsWith(m[1].toLowerCase()))) o.push(m[1], m[2]); else o.push(w); }); return o; };
 // Longueur minimale acceptée pour chaque mot-clé dans les exercices « tape la commande ».
 const MIN = { enable: 2, configure: 4, terminal: 1, interface: 3, ip: 2, address: 3, shutdown: 4, no: 2, hostname: 4, login: 4, local: 3, secret: 3, service: 4, "password-encryption": 4, copy: 3, "running-config": 3, "startup-config": 5, show: 2, brief: 2, "default-gateway": 9, transport: 2, input: 2, ssh: 2, username: 4, "domain-name": 3, ipv6: 4, "unicast-routing": 2, "link-local": 2, route: 2, mac: 3, "address-table": 3, write: 2, memory: 1, ping: 4 };
 const LIT = /^(hostname|secret|username|password)$/i;
 // Le mot tapé x convient-il à la place i de la commande attendue b ?
 const motOk = (m, b, i) => { const w = b[i]; if (i && LIT.test(b[i - 1]) && !(w in MIN && b[i - 1] === "username")) return m === w; const x = m.toLowerCase(), y = w.toLowerCase(); return x === y || (y in MIN && x.length >= MIN[y] && y.startsWith(x)); };
 const accord = (txt, l) => l.some((att) => { const a = mots(txt), b = mots(att); return a.length === b.length && b.every((_, i) => motOk(a[i], b, i)); });

 const okIp = (s) => /^\d+\.\d+\.\d+\.\d+$/.test(s) && s.split(".").every((o) => +o < 256);
 const pref = (m) => { if (!okIp(m)) return -1; const n = CALC.nb(m); for (let p = 0; p <= 32; p++) if (CALC.msk(p) === n) return p; return -1; };
 const INV = "% Invalid input detected at '^' marker.";
 function appareil(type, prep) {
  const c = { type, nom: type === "R" ? "Router" : "Switch", ifs: {}, con: {}, vty: {}, users: {}, sauve: null };
  const defaut = c.nom, noms = type === "R" ? ["GigabitEthernet0/0/0", "GigabitEthernet0/0/1"] : ["FastEthernet0/1", "FastEthernet0/2", "GigabitEthernet0/1", "Vlan1"];
  noms.forEach((n) => (c.ifs[n] = { up: type === "S" && n !== "Vlan1" })); if (prep) prep(c);
  let mode = "user", cur = null;
  const inv = () => c.nom + { user: ">", priv: "#", conf: "(config)#", if: "(config-if)#", line: "(config-line)#" }[mode];
  const trouve = (a, n) => { const l = noms.filter((x) => x.toLowerCase().startsWith(a.toLowerCase()) && x.slice(x.search(/\d/)) === n); return l[0]; };
  const run = () => [`hostname ${c.nom}`, c.enc && "service password-encryption", c.secret && "enable secret 5 $1$mERr$…", c.dom && `ip domain-name ${c.dom}`, ...Object.keys(c.users).map((u) => `username ${u} secret 5 $1$mERr$…`), c.v6r && "ipv6 unicast-routing",
   ...noms.flatMap((n) => { const f = c.ifs[n]; return ["!", `interface ${n}`, f.desc && ` description ${f.desc}`, f.ip ? ` ip address ${f.ip} ${f.m}` : (type === "R" || n === "Vlan1") && " no ip address", ...(f.v6 || []).map((x) => ` ipv6 address ${x}`), !f.up && " shutdown"]; }), "!", c.gw && `ip default-gateway ${c.gw}`, c.ban && `banner motd ^C${c.ban}^C`,
   ...[["line con 0", c.con], [`line vty ${c.vty.n || "0 4"}`, c.vty]].flatMap(([n, l]) => [n, l.pw && ` password ${c.enc ? "7 0822455D0A16" : l.pw}`, l.login && ` login${l.login === 2 ? " local" : ""}`, l.tr && ` transport input ${l.tr}`]), "end"].filter(Boolean).join("\n");
  const bref = () => "Interface              IP-Address      Status                Protocol\n" + noms.map((n) => { const f = c.ifs[n]; return `${n.padEnd(22)} ${(f.ip || "unassigned").padEnd(15)} ${(f.up ? "up" : "administratively down").padEnd(21)} ${f.up ? "up" : "down"}`; }).join("\n");
  const actives = () => noms.filter((n) => c.ifs[n].ip && c.ifs[n].up);
  const routes = () => actives().map((n) => { const f = c.ifs[n], p = pref(f.m); return `C  ${CALC.ip(CALC.net(CALC.nb(f.ip), p))}/${p} is directly connected, ${n}\nL  ${f.ip}/32 is directly connected, ${n}`; }).join("\n") || "Aucune route : aucune interface n’a d’adresse et n’est allumée.";
  const ping = (d) => { if (!okIp(d)) return INV; const v = actives().some((n) => { const f = c.ifs[n], p = pref(f.m); return CALC.net(CALC.nb(f.ip), p) === CALC.net(CALC.nb(d), p); }); return v ? `!!!!!\nSuccess rate is 100 percent (5/5)` : `.....\nSuccess rate is 0 percent (0/5)`; };
  const sauver = () => { c.sauve = run(); return "Building configuration...\n[OK]"; };
  const SHOW = [["show ip interface brief", bref], ["show ip route", () => type === "R" ? routes() : INV], ["show version", () => `Cisco IOS Software (simulateur), ${defaut}`], ["ping <ip>", (d) => ping(d)]];
  const SHOWP = [...SHOW, ["show running-config", run], ["show startup-config", () => c.sauve || "startup-config is not present"], ["copy running-config startup-config", sauver], ["write", sauver], ["write memory", sauver]];
  const va = (m) => () => { mode = m; };
  const ipadr = (a, m) => {
   const f = c.ifs[cur], p = pref(m); if (!okIp(a) || p < 0) return INV; if (type === "S" && cur !== "Vlan1") return INV; const n = CALC.nb(a);
   if (p < 31 && (CALC.net(n, p) === n || CALC.dif(n, p) === n)) return `Bad mask /${p} for address ${a}`;
   const o = noms.find((x) => x !== cur && c.ifs[x].ip && (() => { const g = c.ifs[x], q = Math.min(p, pref(g.m)); return CALC.net(n, q) === CALC.net(CALC.nb(g.ip), q); })()); if (o) return `% ${CALC.ip(CALC.net(n, p))} overlaps with ${o}`;
   f.ip = a; f.m = m;
  };
  const M = {
   user: [["enable", va("priv")], ["exit", () => {}], ...SHOW],
   priv: [["configure terminal", () => { mode = "conf"; return "Enter configuration commands, one per line.  End with CNTL/Z."; }], ["disable", va("user")], ["exit", va("user")], ...SHOWP],
   conf: [["hostname <nom>", (n) => { c.nom = n; }], ["interface <type> <numéro>", (a, n) => { const f = trouve(a, n); if (!f) return `${INV}\nInterfaces ici : ${noms.join(", ")}`; cur = f; mode = "if"; }], ["enable secret <mot>", (m) => { c.secret = m; }], ["service password-encryption", () => { c.enc = 1; }],
    ["banner motd <texte…>", (t) => { const m = /^(\S)(.+)\1$/.exec(t); if (!m) return "Encadre le texte par un même signe, par exemple : banner motd #Acces interdit#"; c.ban = m[2]; }], ["line console 0", () => { cur = "con"; mode = "line"; }], ["line vty <début> <fin>", (a, b) => { if (a !== "0" || !/^(4|15)$/.test(b)) return INV; c.vty.n = `${a} ${b}`; cur = "vty"; mode = "line"; }],
    ["ip domain-name <domaine>", (d) => { c.dom = d; }], ["username <nom> secret <mot>", (u, m) => { c.users[u] = m; }], ["crypto key generate rsa", () => { if (c.nom === defaut) return `% Please define a hostname other than ${defaut}.`; if (!c.dom) return "% Please define a domain-name first."; c.rsa = 1; return `The name for the keys will be: ${c.nom}.${c.dom}\n% Generating 2048 bit RSA keys... [OK]`; }],
    ...(type === "S" ? [["ip default-gateway <ip>", (g) => { if (!okIp(g)) return INV; c.gw = g; }]] : [["ipv6 unicast-routing", () => { c.v6r = 1; }]]), ["end", va("priv")], ["exit", va("priv")], ["do <commande…>", (t) => lancer(t, M.priv.filter((x) => /^(show|ping|copy|write)/.test(x[0])))]],
   if: [["ip address <ip> <masque>", ipadr], ["no ip address", () => { delete c.ifs[cur].ip; }], ["no shutdown", () => { const f = c.ifs[cur]; if (!f.up) { f.up = true; return `%LINK-5-CHANGED: Interface ${cur}, changed state to up`; } }], ["shutdown", () => { c.ifs[cur].up = false; }], ["description <texte…>", (t) => { c.ifs[cur].desc = t; }], ...(type === "R" ? [["ipv6 address <ip/préfixe>", (a) => { if (!/^[0-9a-f:]+\/\d+$/i.test(a)) return INV; (c.ifs[cur].v6 ||= []).push(a.toUpperCase()); }], ["ipv6 address <ip> link-local", (a) => { if (!/^fe[89ab][0-9a-f]:[0-9a-f:]+$/i.test(a)) return INV; (c.ifs[cur].v6 ||= []).push(a.toUpperCase() + " link-local"); }]] : []), ["exit", va("conf")], ["end", va("priv")]],
   line: [["password <mot>", (m) => { c[cur].pw = m; }], ["login", () => { if (!c[cur].pw) { c[cur].login = 1; return "% Login disabled on line, until 'password' is set"; } c[cur].login = 1; }], ["login local", () => { c[cur].login = 2; }], ["no login", () => { c[cur].login = 0; }], ["transport input ssh", () => { if (cur === "con") return INV; c.vty.tr = "ssh"; }], ["transport input telnet", () => { if (cur === "con") return INV; c.vty.tr = "telnet"; }], ["transport input all", () => { if (cur === "con") return INV; c.vty.tr = "all"; }], ["exec-timeout <minutes>", () => {}], ["exit", va("conf")], ["end", va("priv")]]
  };
  function lancer(txt, liste) {
   const a = mots(txt), plein = []; let court = false;
   for (const [mod, f] of liste) {
    const b = mod.split(" "), args = []; let ok = true, exact = 0;
    for (let i = 0; i < b.length && ok; i++) { if (i >= a.length) { court = true; ok = false; break; } if (/…>$/.test(b[i])) { args.push(a.slice(i).join(" ")); exact--; break; } if (b[i][0] === "<") { args.push(a[i]); exact--; } else if (b[i].startsWith(a[i].toLowerCase())) exact += b[i] === a[i].toLowerCase(); else ok = false; }
    if (ok && (a.length === b.length || /…>$/.test(b[b.length - 1]))) plein.push([exact, f, args, mod]);
   }
   if (!plein.length) return court ? "% Incomplete command." : INV;
   plein.sort((x, y) => y[0] - x[0]); if (plein[1] && plein[0][0] === plein[1][0]) return `% Ambiguous command:  "${txt}"`;
   return plein[0][1](...plein[0][2]) || "";
  }
  const exec = (txt) => {
   txt = txt.trim(); if (!txt) return ""; if (txt === "?") return M[mode].map((x) => x[0]).join("\n"); if (/^(\^z|ctrl\+z)$/i.test(txt)) { if (mode !== "user") mode = "priv"; return ""; }
   const l = M[mode], r = lancer(txt, l); if ((mode === "if" || mode === "line") && (r === INV || r === "% Incomplete command.")) { const r2 = lancer(txt, M.conf.filter((x) => !/^(exit|end)$/.test(x[0]))); return r2 === INV ? r : r2; } return r;
  };
  return { c, inv, exec, noms };
 }
 // Interface du terminal. buts : [texte, test(config), indice]. Renvoie score().
 function ecran(r, type, buts, prep) {
  const A = appareil(type, prep), hist = []; let h = 0;
  r.innerHTML = `<ul class="buts"></ul><div class="term"><pre class="sor" tabindex="0" aria-label="Terminal" aria-live="polite"></pre><form><label class="inv"></label><input type="text" aria-label="Commande" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"></form></div><div class="row touches"><button type="button" data-a="?">? Aide</button><button type="button" data-a="h">↑ Précédente</button><button type="button" data-a="i">Indice</button></div><p class="out" aria-live="polite"></p>`;
  const s = r.querySelector(".sor"), i = r.querySelector("input"), v = r.querySelector(".inv"), u = r.querySelector(".buts"), o = r.querySelector(".out"), score = () => buts.filter((b) => b[1](A.c)).length;
  const maj = () => { v.textContent = A.inv(); u.innerHTML = buts.map((b) => `<li class="${b[1](A.c) ? "fait" : ""}">${b[0]}</li>`).join(""); if (score() === buts.length) o.textContent = "Tout est fait. Bien joué !"; };
  const tape = (t) => { const p = A.inv(), x = A.exec(t); s.textContent += `${p} ${t}\n${x ? x + "\n" : ""}`; s.scrollTop = s.scrollHeight; if (t.trim() && t !== "?") { hist.push(t); h = hist.length; } o.textContent = ""; maj(); };
  r.querySelector("form").onsubmit = (e) => { e.preventDefault(); tape(i.value); i.value = ""; };
  r.querySelector(".touches").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.a === "?") tape("?"); else if (b.dataset.a === "h") { if (hist.length) { h = Math.max(0, h - 1); i.value = hist[h]; i.focus(); } } else { const n = buts.find((x) => !x[1](A.c)); o.textContent = n ? n[2] : "Plus rien à faire ici."; } };
  maj(); return { score, A };
 }
 const FICHE = [["Changer de mode", ["enable", "configure terminal", "exit", "end"]], ["Base", ["hostname R1", "enable secret class", "service password-encryption", "banner motd #Acces interdit#"]], ["Console et vty", ["line console 0", "password cisco", "login", "line vty 0 15"]], ["Interface de routeur", ["interface g0/0/0", "ip address 192.168.1.1 255.255.255.0", "ipv6 address 2001:db8:acad:1::1/64", "no shutdown"]], ["Adresse d’un switch", ["interface vlan 1", "ip address 192.168.1.2 255.255.255.0", "no shutdown", "exit", "ip default-gateway 192.168.1.1"]], ["SSH", ["ip domain-name tri.lan", "crypto key generate rsa", "username admin secret Tri2027", "line vty 0 15", "transport input ssh", "login local"]], ["Vérifier", ["show ip interface brief", "show running-config", "show ip route", "show mac address-table", "ping 192.168.1.1", "traceroute 8.8.8.8"]], ["Sauvegarder", ["copy running-config startup-config"]]];
 return { accord, mots, motOk, appareil, ecran, pref, FICHE };
})();
if (typeof module !== "undefined") module.exports = CISCO;
