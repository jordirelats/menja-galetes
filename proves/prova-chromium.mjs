#!/usr/bin/env node
// Prova la versió per al Chromium en un Vivaldi a part (sense finestra, perfil temporal),
// amb el servidor de proves local. No toca el teu perfil del Vivaldi.
//
//     node proves/prova-chromium.mjs
//
// Els noms de prova (*.test, www.prova.gob.es, h.online-metrix.net) van al servidor local amb
// --host-resolver-rules: no surt res a internet.
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { CDP, dorm } from "./cdp.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ARREL = join(AQUI, "..");
const EXT = process.env.MG_EXT || join(ARREL, "construit", "menja-galetes-chromium");   // MG_EXT=<carpeta>: una altra còpia
const WEB = "http://localhost:8775";
const PORT = 9334;
const resultats = [];

function comprova(nom, ok, detall = "") {
  resultats.push(!!ok);
  console.log((ok ? "  OK     " : "  FALLA  ") + nom + (detall !== "" && detall !== undefined ? "  ·  " + String(detall).slice(0, 160) : ""));
}

// L'identificador d'una extensió desempaquetada surt del camí de la carpeta.
const idDe = (cami) => [...createHash("sha256").update(cami).digest("hex").slice(0, 32)]
  .map((c) => String.fromCharCode(97 + parseInt(c, 16))).join("");

execFileSync("python3", [join(ARREL, "eines", "construeix-chromium.py")]);
const servidor = spawn("python3", ["-c", `import sys, time; sys.path.insert(0, ${JSON.stringify(AQUI)}); import servidor; servidor.engega(); time.sleep(100000)`], { stdio: "ignore" });
const perfil = mkdtempSync(join(tmpdir(), "menja-galetes-vivaldi-"));
const id = idDe(realpathSync(EXT));
mkdirSync(join(perfil, "Default"));
// L'interruptor «Permet els scripts d'usuari», ja encès (al teu Vivaldi l'has d'encendre tu).
writeFileSync(join(perfil, "Default", "Preferences"), JSON.stringify({ extensions: { ui: { developer_mode: true }, settings: { [id]: { user_scripts_enabled: true } } } }));
// Per defecte, el Vivaldi. Amb NAVEGADOR=chrome, el Google Chrome.
const ambChrome = process.env.NAVEGADOR === "chrome";
const binari = ambChrome
  ? realpathSync(execFileSync("sh", ["-c", "command -v google-chrome"]).toString().trim())
  : realpathSync(execFileSync("sh", ["-c", "command -v vivaldi"]).toString().trim()).replace(/vivaldi$/, "vivaldi-bin");
console.log("Navegador:", binari);
const nav = spawn(binari, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  // El Chrome (des de la 137) ja no carrega extensions des de la línia d'ordres: es carrega amb
  // l'ordre Extensions.loadUnpacked del protocol, que demana aquest permís.
  ...(ambChrome ? ["--enable-unsafe-extension-debugging"] : [`--load-extension=${EXT}`]),
  `--user-data-dir=${perfil}`, `--remote-debugging-port=${PORT}`,
  "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable",
  "--host-resolver-rules=MAP traductor.test 127.0.0.1, MAP repte.test 127.0.0.1, MAP challenges.cloudflare.com 127.0.0.1, MAP diari.test 127.0.0.1, MAP www.bancprova.test 127.0.0.1, MAP www.prova.gob.es 127.0.0.1, MAP botiga.test 127.0.0.1, MAP h.online-metrix.net 127.0.0.1, MAP revista.test 127.0.0.1, MAP amagat.test 127.0.0.1, MAP bucle.test 127.0.0.1, MAP static.hotjar.com 127.0.0.1, MAP us1.list-manage.com 127.0.0.1, MAP l.facebook.com 127.0.0.1, MAP vell.test 127.0.0.1, MAP premsa.test 127.0.0.1",
  "about:blank"], { stdio: "ignore" });

let c;
try {
  let v;
  for (let i = 0; i < 60 && !v; i++) { await dorm(500); try { v = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch (e) { /* encara no */ } }
  c = await CDP.connecta(v.webSocketDebuggerUrl);
  if (ambChrome) console.log("Carregada:", JSON.stringify(await c.envia("Extensions.loadUnpacked", { path: EXT })));
  let sw;
  for (let i = 0; i < 20 && !sw; i++) { await dorm(500); sw = (await c.objectius()).find((t) => t.type === "service_worker" && t.url.startsWith(`chrome-extension://${id}/`)); }
  if (!sw) throw new Error("no trobo el fons de l'extensió " + id);
  const fons = await c.connectaA(sw.targetId);
  const alFons = (expr) => c.avalua(fons, expr);
  console.log("Extensió:", id, "· scripts d'usuari:", await alFons("llest.then(() => scriptsUsuari)"));
  await alFons(`chrome.storage.local.get('config').then(s => chrome.storage.local.set({config: Object.assign(s.config || {}, {urlPais: "${WEB}/pais", retardMenjar: 2})}))`);
  await dorm(500);
  console.log("País:", await alFons(`tracta({tipus: "comprovaPais"}, {}).then(JSON.stringify)`));

  // Una pestanya per a les proves.
  const { targetId: pT } = await c.envia("Target.createTarget", { url: "about:blank" });
  const pag = await c.connectaA(pT);
  const ves = async (url, espera = 1200) => { await c.envia("Page.navigate", { url }, pag); await dorm(espera); };
  const aPagina = (expr) => c.avalua(pag, expr);
  const info = async () => {
    for (let i = 0; i < 40; i++) {
      try { const t = await aPagina("(document.getElementById('info') || {}).textContent"); if (t && t !== "...") return JSON.parse(t); } catch (e) { /* encara no */ }
      await dorm(250);
    }
    return {};
  };
  const galetes = async () => (await c.envia("Storage.getCookies", {})).cookies;

  // ---- 1. La primera galeta ----
  console.log("\n1. La primera galeta");
  await ves(`${WEB}/primera`, 1500);
  const i1 = await info();
  await dorm(800);
  let gs = await galetes();
  const ga = gs.find((g) => g.name === "_ga" && g.domain === "localhost");
  comprova("_ga (per capçalera): falsa just després", ga && ga.value !== "GA1.1.111111111.1700000000", ga && ga.value);
  comprova("_ga és de sessió", ga && ga.session);
  const fbp = gs.find((g) => g.name === "_fbp");
  comprova("_fbp (per JavaScript): falsa abans de desar-se", fbp && fbp.value !== "fb.1.1700000000000.222222222", fbp && fbp.value);
  const ses = gs.find((g) => g.name === "sessio");
  comprova("sessio (de funcionament), tal qual", ses && ses.value === "abc123");
  const tercers = gs.filter((g) => g.domain === "127.0.0.1" && ["IDE", "pref"].includes(g.name));
  comprova("les galetes de tercers per capçalera (IDE, pref) no es desen", tercers.length === 0, tercers.map((g) => g.name).join(","));
  comprova("document.cookie del web porta la falsa", !String(i1.cookie).includes("GA1.1.111111111"), i1.cookie);

  // ---- 2. La disfressa ----
  console.log("\n2. La disfressa (el que veu la pàgina)");
  console.log("   ", JSON.stringify(i1).slice(0, 500));
  comprova("userAgent: un Chrome de Windows o Mac", /Chrome\/\d+\.0\.0\.0/.test(i1.userAgent) && !/Linux|Headless/.test(i1.userAgent), i1.userAgent);
  comprova("platform: Win32 o MacIntel", ["Win32", "MacIntel"].includes(i1.platform), i1.platform);
  comprova("idioma de la disfressa (castellà)", String((i1.languages || [])[0]).startsWith("es"), i1.languages);
  comprova("Intl.locale també", String(i1.locale).startsWith("es"), i1.locale);
  comprova("zona horària d'Espanya", i1.zona === "Europe/Madrid", i1.zona);
  comprova("nuclis falsos", [4, 8, 12, 16].includes(i1.nuclis), i1.nuclis);
  comprova("canvas: el mateix soroll dues vegades", i1.canvas1 === i1.canvas2);
  comprova("WebRTC: IP falsa i de ningú", String(i1.rtc).includes(" 100.") && !String(i1.rtc).includes("83.45.10.20"), i1.rtc);
  const uad = await aPagina("navigator.userAgentData ? navigator.userAgentData.platform : 'sense'");
  comprova("userAgentData.platform: Windows o macOS", ["Windows", "macOS"].includes(uad), uad);
  await ves(`${WEB}/primera`, 1200);
  const i1b = await info();
  comprova("en tornar-hi, la mateixa disfressa", i1b.userAgent === i1.userAgent && JSON.stringify(i1b.screen) === JSON.stringify(i1.screen));

  // ---- 2b. Enllaços ----
  await ves(`${WEB}/simple?fbclid=IwAR0abc&utm_source=newsletter&gclid=Cj0K&id=5`, 1000);
  const net = await aPagina("location.href");
  comprova("enllaç: fbclid, gclid i utm_ fora; id=5 es queda", net === `${WEB}/simple?id=5`, net);

  // ---- 3. Les capçaleres ----
  console.log("\n3. Les capçaleres");
  await ves(`${WEB}/eco`, 1000);
  const ecoCru = JSON.parse(await aPagina("document.body.textContent"));
  const eco = {};
  for (const [k, v] of Object.entries(ecoCru)) eco[k] = eco[k.toLowerCase()] = v;   // el nom, en majúscules o minúscules
  eco["X-Forwarded-For"] = eco["x-forwarded-for"];
  comprova("User-Agent de la capçalera = el de la pàgina", eco["User-Agent"] === i1.userAgent, eco["User-Agent"]);
  comprova("Accept-Language en castellà", String(eco["Accept-Language"]).startsWith("es"), eco["Accept-Language"]);
  // La IP falsa de X-Forwarded-For només va als tercers: al web que visites, no (GLS, 24/11/2026).
  comprova("X-Forwarded-For: el web que visites no la rep", !eco["X-Forwarded-For"], eco["X-Forwarded-For"]);
  const eco3Cru = JSON.parse(await aPagina("fetch('http://diari.test:8775/eco').then((r) => r.text(), () => '{}')"));
  const eco3 = {};
  for (const [k, v] of Object.entries(eco3Cru)) eco3[k.toLowerCase()] = v;
  const xff = String(eco3["x-forwarded-for"] || "0.0.0.0").split(".");
  comprova("X-Forwarded-For: un tercer rep una IP de ningú (100.64.0.0/10)", xff[0] === "100" && +xff[1] >= 64 && +xff[1] <= 127, eco3["x-forwarded-for"]);
  comprova("Sec-CH-UA-Platform de la disfressa", /Windows|macOS/.test(eco["sec-ch-ua-platform"] || eco["Sec-CH-UA-Platform"] || ""), eco["sec-ch-ua-platform"]);
  await ves(`${WEB}/sw-prova`, 2500);
  const swi = await info();
  comprova("les peticions del service worker porten la mateixa disfressa", swi.sw === i1.userAgent, swi.sw || swi.error);

  // ---- 4. L'avís de galetes ----
  console.log("\n4. L'avís de galetes");
  await ves(`${WEB}/avis`, 800);
  let estat = "";
  for (let i = 0; i < 20 && estat !== "acceptat"; i++) { await dorm(300); estat = await aPagina("document.getElementById('estat').textContent"); }
  comprova("ha acceptat l'avís per tu", estat === "acceptat", estat);

  // ---- 5. La finestreta ----
  console.log("\n5. La finestreta");
  // El web, en una altra pestanya; la finestreta, a la de proves.
  const { targetId: wT } = await c.envia("Target.createTarget", { url: `${WEB}/primera` });
  await dorm(1500);
  await ves(`chrome-extension://${id}/finestreta/finestreta.html?web=${WEB}/primera`, 1800);
  const fin = pag;
  const text = await c.avalua(fin, "document.body.innerText");
  comprova("la finestreta diu «Primera galeta: menjada»", text.includes("Primera galeta: menjada"), text.slice(0, 80).replace(/\n/g, " "));
  // (Aquí només hi surt _ga: la _fbp ja es va crear a la secció 1, i per JavaScript només s'avisa la primera vegada.)
  comprova("i què fa cada galeta: _ga (Google Analytics)", text.includes("Google Analytics") && text.includes("durant 2 anys"));
  comprova("la finestreta ensenya la IP de debò", text.includes("192.0.2.1"));
  comprova("i la ubicació que diu la IP (Espanya, a prop de Barcelona)", text.includes("Espanya, a prop de Barcelona"));
  await c.envia("Emulation.setDeviceMetricsOverride", { width: 400, height: 900, deviceScaleFactor: 1, mobile: false }, fin);
  await dorm(300);
  const alt = await c.avalua(fin, "document.documentElement.scrollHeight");
  await c.envia("Emulation.setDeviceMetricsOverride", { width: 400, height: alt, deviceScaleFactor: 1, mobile: false }, fin);
  await dorm(300);
  const png = await c.envia("Page.captureScreenshot", { format: "png" }, fin);
  mkdirSync(join(AQUI, "captures"), { recursive: true });
  writeFileSync(join(AQUI, "captures", "finestreta-vivaldi.png"), Buffer.from(png.data, "base64"));
  await c.envia("Emulation.clearDeviceMetricsOverride", {}, fin);
  await c.envia("Target.closeTarget", { targetId: wT });

  // ---- 6. En tancar la pestanya ----
  console.log("\n6. En tancar la pestanya, se les menja");
  await ves("about:blank", 300);
  let queden = [];
  for (let i = 0; i < 60; i++) {
    await dorm(1000);
    queden = (await galetes()).filter((g) => g.domain === "localhost").map((g) => g.name);
    if (!queden.length) break;
  }
  comprova("no queda cap galeta de localhost", !queden.length, queden.join(", "));

  // ---- 7. Japó: hora, marcs i treballadors ----
  console.log("\n7. L'hora del Japó, els marcs i els treballadors de blob");
  await fetch(`${WEB}/pais?posa=JP`);
  console.log("   ", await alFons(`tracta({tipus: "comprovaPais"}, {}).then(JSON.stringify)`));
  await ves(`${WEB}/zona`, 1200);
  const z = await info();
  comprova("getTimezoneOffset del Japó (-540)", z.offset === -540, z.offset);
  comprova("new Date(…10:30).getHours() torna 10, i en UTC són la 1", z.hores === 10 && z.utc === 1, `${z.hores} / ${z.utc}`);
  comprova("Date.parse i el text, del Japó", z.parse === true && String(z.text).includes("GMT+0900"), z.text);
  comprova("Intl: Asia/Tokyo i japonès", z.intl === "Asia/Tokyo" && String(z.locale).startsWith("ja"), `${z.intl} · ${z.locale}`);
  await ves(`${WEB}/marcs`, 1200);
  const mc = await info();
  comprova("marc nou i window[0]: disfressats", mc.marc === mc.top && ["Win32", "MacIntel"].includes(mc.index), `${mc.index} · ${mc.error || ""}`);
  comprova("marc nou: zona del Japó", mc.zonaMarc === "Asia/Tokyo", mc.zonaMarc);
  comprova("galeta posada des d'un marc, menjada", !String(mc.cookieMarc).includes("GA1.1.444444444"), mc.cookieMarc);
  await ves(`${WEB}/treballadors`, 2500);
  const tr = await info();
  const blob = tr.blob || {};
  comprova("treballador de blob: navegador i zona falsos", blob.ua === tr.top && blob.zona === "Asia/Tokyo", JSON.stringify(blob).slice(0, 120));
  // Blobs que el web revoca just després de crear el treballador, com fa la verificació de Cloudflare.
  for (const qui of ["revocat", "modul", "senseTipus"]) {
    const t = tr[qui] || {};
    comprova(`treballador de blob revocat (${qui}): funciona i va disfressat`, t.ua === tr.top && t.zona === "Asia/Tokyo", JSON.stringify(tr[qui]).slice(0, 120));
  }
  comprova("treballador de blob: corre a l'adreça que ha fet la pàgina", (tr.revocat || {}).adreca === tr.adrecaRevocat,
    `${(tr.revocat || {}).adreca} · ${tr.adrecaRevocat}`);
  const sc = tr.script || {};
  comprova("blob de JavaScript en un <script>: funciona i no hi canvia res",
    sc.fet === 1 && sc.zona === sc.zonaAbans && String(sc.zona).startsWith("Asia/Tokyo"), JSON.stringify(sc));
  comprova("URL.createObjectURL es diu igual", tr.nomCrea === "createObjectURL", tr.nomCrea);

  // ---- 8. Web de confiança ----
  console.log("\n8. Web de confiança");
  await alFons(`tracta({tipus: "confia", lloc: "localhost", si: true, tabId: -1}, {})`);
  await dorm(800);
  await ves(`${WEB}/primera`, 1500);
  const i8 = await info();
  comprova("sense disfressa", /Linux/.test(i8.userAgent), i8.userAgent);
  gs = await galetes();
  const ga8 = gs.find((g) => g.name === "_ga" && g.domain === "localhost");
  comprova("però la _ga (de Google), menjada igualment", ga8 && ga8.value !== "GA1.1.111111111.1700000000", ga8 && ga8.value);
  const ses8 = gs.find((g) => g.name === "sessio" && g.domain === "localhost");
  comprova("i la sessió, tal qual", ses8 && ses8.value === "abc123");

  // ---- 9. Contrasenya ----
  console.log("\n9. Una pàgina amb contrasenya va sense disfressa");
  await ves("http://127.0.0.1:8775/entrada", 3000);
  const i9 = await info();
  comprova("s'ha tornat a carregar, amb el navegador de debò", /Linux/.test(i9.userAgent) && i9.carrega >= 2, `${i9.userAgent} · càrregues ${i9.carrega}`);

  // ---- 10. Bancs, governs i sistemes contra el frau ----
  console.log("\n10. Bancs i governs de tot el món");
  await ves("http://diari.test:8775/simple", 1200);
  comprova("un diari qualsevol: disfressat", !/Linux/.test((await info()).userAgent));
  await ves("http://www.bancprova.test:8775/simple", 1500);
  const b = await info();
  comprova("un banc pel nom: navegador de debò", /Linux/.test(b.userAgent), b.userAgent);
  comprova("la sessió del banc, tal qual", String(b.cookie).includes("sessio=banc123"), b.cookie);
  await ves("http://www.prova.gob.es:8775/simple", 1200);
  comprova("un govern (.gob.es): navegador de debò", /Linux/.test((await info()).userAgent));
  await ves("http://botiga.test:8775/antifrau", 3500);
  const e = await info();
  comprova("una botiga amb sistema contra el frau: navegador de debò", /Linux/.test(e.userAgent), e.userAgent);

  // ---- 11. Les correccions de la revisió del 10/11/2026 ----
  console.log("\n11. Les correccions de la revisió");
  await ves("http://revista.test:8775/marc-entrada", 4000);
  const r11 = await info();
  comprova("marc d'un altre web amb contrasenya i sense «referrer»: cap bucle de recàrregues", r11.carrega <= 2, `càrregues ${r11.carrega}`);
  const ra = JSON.parse(await alFons("JSON.stringify(cfg.realAuto)"));
  comprova("i a la llista automàtica no hi ha cap «atzar:»", !ra.some((x) => x.includes("atzar")), ra.join(", "));
  await ves("http://diari.test:8775/simple?plataforma=1", 1200);
  const tabDiari = await alFons(`chrome.tabs.query({}).then(ts => ts.find(t => (t.url || "").includes("diari.test")).id)`);
  await aPagina("location.href = 'http://amagat.test:8775/res'");
  await dorm(1500);
  const llocAra = await alFons(`(pestanyes.get(${tabDiari}) || {}).lloc`);
  comprova("una baixada (resposta 204): la pestanya continua essent del diari", llocAra === "diari.test", llocAra);
  const uaAra = await aPagina("fetch('/eco').then(r => r.json()).then(e => e['User-Agent'] || e['user-agent'])");
  comprova("i les capçaleres continuen essent les de la disfressa del diari", !/Linux/.test(uaAra), uaAra);
  gs = await galetes();
  const uid = gs.find((g) => g.name === "UID" && g.domain === "diari.test");
  comprova("UID (un nom genèric) no es toca", uid && uid.value === "uid-real-1", uid && uid.value);

  // ---- 12. El mico ----
  console.log("\n12. «Menja-te-les totes ara»: el personatge");
  await ves(`chrome-extension://${id}/opcions/opcions.html`, 1000);
  const tria12 = JSON.parse(await aPagina(`(async () => {
    const ids = [...document.querySelectorAll('.personatge')].map((e) => e.dataset.id);
    const abans = document.querySelector('.personatge.on').dataset.id;
    document.querySelector(".personatge[data-id='os']").click();
    await new Promise((r) => setTimeout(r, 300));
    const desatOs = (await chrome.storage.local.get('config')).config.personatge;
    document.getElementById('mira').click();
    await new Promise((r) => setTimeout(r, 300));
    const mira = !!document.getElementById('menja-galetes-monstre');
    document.querySelector(".personatge[data-id='mico']").click();
    await new Promise((r) => setTimeout(r, 300));
    const desatMico = (await chrome.storage.local.get('config')).config.personatge;
    return JSON.stringify({ ids, abans, desatOs, mira, desatMico });
  })()`));
  comprova("a les opcions es tria qui se les menja: el mico (per defecte), l'ós rentador o el bufó",
    tria12.ids.join() === "mico,os,bufo" && tria12.abans === "mico" && tria12.desatOs === "os" && tria12.desatMico === "mico", JSON.stringify(tria12));
  comprova("«Mira'l» el fa sortir a les mateixes opcions", tria12.mira, JSON.stringify(tria12));
  await ves("http://diari.test:8775/simple", 1200);
  await aPagina("document.body.dataset.abans = '1'");
  const tab12 = await alFons(`chrome.tabs.query({}).then(ts => ts.find(t => (t.url || "").includes("diari.test")).id)`);
  const resp12 = await alFons(`tracta({tipus: "menjaAra", lloc: "diari.test", tabId: ${tab12}}, {}).then(JSON.stringify)`);
  let vist = false;
  for (let i = 0; i < 30 && !vist; i++) { vist = await aPagina("!!document.getElementById('menja-galetes-monstre')"); if (!vist) await dorm(100); }
  comprova("surt el personatge triat (el mico)", vist, resp12);
  await dorm(1600);
  writeFileSync(join(AQUI, "captures", "monstre-vivaldi.png"), Buffer.from((await c.envia("Page.captureScreenshot", { format: "png" }, pag)).data, "base64"));
  await dorm(4800);
  writeFileSync(join(AQUI, "captures", "monstre-bombolla-vivaldi.png"), Buffer.from((await c.envia("Page.captureScreenshot", { format: "png" }, pag)).data, "base64"));
  let recarregada = false;
  for (let i = 0; i < 50 && !recarregada; i++) {
    await dorm(250);
    try { recarregada = await aPagina("!!document.body && !document.body.dataset.abans && !document.getElementById('menja-galetes-monstre')"); } catch (e) { /* recarregant */ }
  }
  comprova("quan marxa, la pàgina es torna a carregar (i el personatge ja no hi és)", recarregada);

  // ---- 13. Un web que la disfressa fa tornar boig ----
  console.log("\n13. Un web que es torna a carregar sense parar");
  await ves("http://bucle.test:8775/bucle", 6000);
  const b13 = await info();
  await dorm(1500);
  const b13b = await info();
  comprova("el web que es tornava a carregar sense parar, ara sense disfressa", /Linux/.test(b13b.userAgent), `${b13b.userAgent} · càrregues ${b13b.carrega}`);
  comprova("i ja no es torna a carregar", b13b.carrega < 15 && b13b.carrega === b13.carrega, `càrregues ${b13.carrega} → ${b13b.carrega}`);
  const ra13 = JSON.parse(await alFons("JSON.stringify({ temporals: Object.keys(realTemporal).filter(temporal), auto: cfg.realAuto })"));
  comprova("bucle.test, sense disfressa una estona (no per sempre)", ra13.temporals.includes("bucle.test") && !ra13.auto.includes("bucle.test"), JSON.stringify(ra13));

  // ---- 14. Les idees de l'11/11/2026 ----
  console.log("\n14. Gravadors, espies, rebots, GPC, galetes velles i el resum");
  await ves("http://diari.test:8775/gpc", 1200);
  const g14 = await info();
  comprova("GPC: la pàgina veu navigator.globalPrivacyControl", g14.gpc === true, JSON.stringify(g14));
  await ves("http://diari.test:8775/eco", 1000);
  const eco14 = JSON.parse(await aPagina("document.body.textContent"));
  const gpcCap = eco14["Sec-GPC"] || eco14["sec-gpc"];
  comprova("GPC: el web rep Sec-GPC: 1", gpcCap === "1", gpcCap);
  await ves("http://diari.test:8775/gravador", 2200);
  const gr14 = await info();
  comprova("el gravador de sessió (Hotjar) no s'ha carregat, i l'script normal sí", gr14.gravador === false && gr14.control === true, JSON.stringify(gr14));
  await ves("http://diari.test:8775/correu", 2200);
  const cor14 = await info();
  comprova("l'espia del correu (Mailchimp) no s'ha carregat, i la imatge normal sí", cor14.espia === "error" && cor14.normal === "load", JSON.stringify(cor14));
  // El correu, en una altra pestanya (sense llegir-la: al Vivaldi sense finestra, llegir una pestanya nova es penja);
  // la finestreta, a la de proves.
  const { targetId: w14 } = await c.envia("Target.createTarget", { url: "http://diari.test:8775/correu" });
  await dorm(2500);
  await ves(`chrome-extension://${id}/finestreta/finestreta.html?web=http://diari.test:8775/correu`, 1800);
  const text14 = await aPagina("document.body.innerText");
  comprova("la finestreta diu que el web et volia gravar (Hotjar)", text14.includes("Aquest web et volia gravar") && text14.includes("Hotjar"));
  comprova("i quants espies de correu s'ha menjat", text14.includes("de correu menjat") && text14.includes("Mailchimp"));
  comprova("i el resum de la setmana", /aquesta setmana/i.test(text14) && /m'he menjat/i.test(text14));
  await c.envia("Emulation.setDeviceMetricsOverride", { width: 400, height: 900, deviceScaleFactor: 1, mobile: false }, pag);
  await dorm(300);
  const alt14 = await aPagina("document.documentElement.scrollHeight");
  await c.envia("Emulation.setDeviceMetricsOverride", { width: 400, height: alt14, deviceScaleFactor: 1, mobile: false }, pag);
  await dorm(300);
  writeFileSync(join(AQUI, "captures", "finestreta-noves-vivaldi.png"), Buffer.from((await c.envia("Page.captureScreenshot", { format: "png" }, pag)).data, "base64"));
  await c.envia("Emulation.clearDeviceMetricsOverride", {}, pag);
  await c.envia("Target.closeTarget", { targetId: w14 });
  await ves("http://l.facebook.com:8775/l.php?u=http%3A%2F%2Fdiari.test%3A8775%2Fsimple%3Fid%3D7%26utm_source%3Dfb&h=AT0x", 2000);
  const url14 = await aPagina("location.href");
  comprova("rebot de Facebook: directament al web, sense el comptador ni utm_", url14 === "http://diari.test:8775/simple?id=7", url14);
  await ves("http://diari.test:8775/simple", 1200);
  await alFons(`chrome.cookies.set({url: "http://vell.test:8775/", name: "antiga", value: "1", expirationDate: Date.now() / 1000 + 86400 * 365})`);
  await alFons(`chrome.storage.local.get("protegides").then((s) => chrome.storage.local.set({protegides: [...(s.protegides || []), "vell.test|antiga", "diari.test|sessio"]}))`);
  const v14 = await alFons(`tracta({tipus: "menjaVelles", ara: Date.now() + 40 * 864e5}, {}).then(JSON.stringify)`);
  gs = await galetes();
  comprova("galetes velles: les d'un web on no vas fa 40 dies, menjades", !gs.some((g) => g.name === "antiga"), v14);
  comprova("però les d'un web obert es queden", gs.some((g) => g.name === "sessio" && g.domain === "diari.test"));
  await dorm(1500);
  const rs14 = JSON.parse(await alFons(`chrome.storage.local.get("resum").then((s) => JSON.stringify(s.resum || {}))`));
  comprova("el resum compta galetes, gravadors, espies i rebots", rs14.galetes > 0 && rs14.gravadors >= 1 && rs14.espies >= 1 && rs14.rebots >= 1
    && (rs14.empreses || {}).Google > 0, JSON.stringify(rs14));
  await alFons(`tracta({tipus: "senseDisfressa", lloc: "diari.test", minuts: 1}, {})`);
  await ves("http://diari.test:8775/simple", 1500);
  const t14 = await info();
  comprova("«Compara-la sense disfressa»: el web va sense disfressa una estona", /Linux/.test(t14.userAgent), t14.userAgent);

  // ---- 15. La revisió a fons del 12/11/2026 ----
  console.log("\n15. La revisió a fons del 12/11/2026");
  await ves("http://premsa.test:8775/revisio", 1500);
  const rv = await info();
  comprova("WebGL: readPixels porta el soroll de l'empremta", (rv.readPixels || 0) > 0, String(rv.readPixels));
  comprova("OffscreenCanvas: el mateix soroll que el canvas (i no la imatge neta)", rv.offscreen === rv.canvas && rv.offscreen !== rv.net,
    `canvas ${rv.canvas} · offscreen ${rv.offscreen} · net ${rv.net}`);
  comprova("devicePixelRatio lliga amb el sistema de la disfressa",
    (rv.platform === "MacIntel" && rv.dpr === 2) || (rv.platform === "Win32" && [1, 1.25, 1.5].includes(rv.dpr)), `${rv.platform} · ${rv.dpr}`);
  comprova("WebRTC: el candidat i toJSON() porten la IP falsa", !String(rv.candidat).includes("203.0.113.7") && !String(rv.json).includes("203.0.113.7")
    && String(rv.json).includes("100."), `${rv.candidat} · ${rv.json} · ${rv.webrtcError}`);
  comprova("WebRTC: les IPv6 també", rv.ipv6 && !String(rv.ipv6).includes("2001:db8"), String(rv.ipv6));
  comprova("WebRTC: getStats() continua funcionant", rv.stats === true, String(rv.webrtcError));
  // La pàgina no pot desfer el soroll canviant Math (al Chromium el codi és dins de la pàgina).
  await ves("http://premsa.test:8775/revisio", 1200);
  const sm = await aPagina(`(() => { const mn = Math.min, mx = Math.max, fl = Math.floor; Math.min = () => 0; Math.max = () => 0; Math.floor = () => 0;
    const c = document.createElement("canvas"); c.width = 200; c.height = 100; const x = c.getContext("2d");
    x.fillStyle = "#336699"; x.fillRect(0, 0, 200, 100); x.fillStyle = "#ffcc00"; x.fillRect(20, 20, 60, 40);
    const d = x.getImageData(0, 0, 200, 100).data; Math.min = mn; Math.max = mx; Math.floor = fl;
    let h = 2166136261; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; })()`);
  comprova("canviar Math.min/max/floor no treu el soroll del canvas", sm === rv.canvas && sm !== rv.net, `${sm} · ${rv.canvas} · net ${rv.net}`);
  const capc = JSON.parse(await alFons(`chrome.declarativeNetRequest.getDynamicRules().then((rs) => JSON.stringify(rs.filter((x) => x.id >= PRIMER_ID_LLOC && x.condition.requestDomains && x.condition.requestDomains.includes("premsa.test")).map((x) => x.action.requestHeaders.map((h) => h.header))))`));
  comprova("regla del web per al document (i les pistes del navegador: client hints)",
    capc.length === 1 && capc[0].includes("user-agent") && capc[0].includes("sec-ch-ua-platform-version") && capc[0].includes("sec-ch-ua-arch"), JSON.stringify(capc));
  await ves("http://premsa.test:8775/avis-formulari", 2500);
  const e1 = await aPagina("document.getElementById('estat1').textContent");
  const e2 = await aPagina("document.getElementById('estat2').textContent");
  comprova("avisos: un «Acceptar» dins d'un formulari no es clica mai", e1 === "no", e1);
  comprova("i el «D'acord» d'un avís de galetes, sí", e2 === "clicat", e2);
  await ves("http://premsa.test:8775/marc-anunci", 3000);
  const ra15 = JSON.parse(await alFons("JSON.stringify(cfg.realAuto)"));
  comprova("un anunci (un marc d'un altre web) amb contrasenya no treu la disfressa al web", !ra15.includes("premsa.test"), ra15.join(", "));
  // La casella de Cloudflare (Turnstile) dins d'un web normal, com DeepL: el web, sense disfressa. (El Chromium
  // va sempre per https a cloudflare.com i aquí la petició falla, però ja es veu que la pàgina la demana.)
  await ves("http://traductor.test:8775/casella-cf", 4000);
  const ra16 = JSON.parse(await alFons("JSON.stringify(cfg.realAuto)"));
  comprova("casella de Cloudflare dins d'un web: el web passa a anar sense disfressa", ra16.includes("traductor.test"), ra16.join(", "));
  const i16 = JSON.parse(await aPagina("document.getElementById('info').textContent"));
  // (La primera càrrega era disfressada: si ara diu Linux, és que s'ha tornat a carregar.)
  comprova("i es torna a carregar amb el navegador de debò", String(i16.platform).startsWith("Linux"), JSON.stringify(i16));
  // La pàgina de verificació de Cloudflare (403 i «cf-mitigated: challenge»), com fwupd.org: continua disfressada.
  await ves("http://repte.test:8775/repte-cf", 3000);
  const ra16b = JSON.parse(await alFons("JSON.stringify(cfg.realAuto)"));
  const i16b = JSON.parse(await aPagina("document.getElementById('info').textContent"));
  comprova("pàgina de verificació de Cloudflare: continua disfressada, sense tornar-se a carregar",
    !ra16b.includes("repte.test") && !String(i16b.platform).startsWith("Linux") && i16b.carrega === 1, JSON.stringify([ra16b, i16b]));
  await aPagina(`window.postMessage({ __menjaGaletes: 1, missatge: { tipus: "galeta", nom: "inventada", lloc: "premsa.test", original: "x", fals: "y" } }, "*")`);
  await dorm(500);
  const g15 = JSON.parse(await alFons(`chrome.tabs.query({}).then((ts) => { const t = ts.find((x) => (x.url || "").includes("premsa.test")); return JSON.stringify(((t && pestanyes.get(t.id)) || {}).galetes || []); })`));
  comprova("la pàgina no pot inventar-se galetes menjades (només en passen de seguiment)", !JSON.stringify([...g15]).includes("inventada"), JSON.stringify(g15));
} catch (err) {
  console.log("ERROR:", err.message);
  resultats.push(false);
} finally {
  try { c && c.tanca(); } catch (e) { /* res */ }
  nav.kill(); servidor.kill();
  await dorm(800);
  rmSync(perfil, { recursive: true, force: true });
}
const bons = resultats.filter(Boolean).length;
console.log(`\n${bons} de ${resultats.length} proves bé`);
process.exit(bons === resultats.length ? 0 : 1);
