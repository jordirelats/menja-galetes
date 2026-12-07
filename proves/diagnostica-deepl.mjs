#!/usr/bin/env node
// Diagnosi del traductor de DeepL amb la comprovació d'humà de Cloudflare (07/12/2026): obre un Chrome o un
// Vivaldi amb finestra (dins d'un Xvfb, perquè el mode sense finestra ja fa sospitar els webs), escriu un text
// al traductor i mira si el tradueix, si surt la comprovació i si el web ha passat a «sense disfressa».
//
//     node proves/diagnostica-deepl.mjs [sense|amb|totes] [segons]
//     NAVEGADOR=vivaldi …     → amb el Vivaldi (per defecte, el Google Chrome)
//     COPIA_PERFIL=1 …        → amb la disfressa exacta del Vivaldi de l'usuari: copia el secret, les èpoques i
//                               el país de l'emmagatzematge de l'extensió de la botiga (no els mostra)
//     APAGA=navegador,… …     → apaga aquestes parts de la disfressa
//     MG_EXT=<carpeta> …      → una altra còpia de l'extensió per al Chromium
//
// Va a internet de debò (només a DeepL i al que DeepL carregui), sense entrar a cap compte. No clica mai la
// casella de la comprovació: només mira si passa sola. Les captures van a proves/captures/deepl-*.png.
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync, existsSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { CDP, dorm } from "./cdp.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ARREL = join(AQUI, "..");
const EXT = process.env.MG_EXT || join(ARREL, "construit", "menja-galetes-chromium");
const ID_BOTIGA = "fdedejjenjichjnbipfgcgpmjebgghmc";
const quines = (process.argv[2] || "totes") === "totes" ? ["sense", "amb"] : [process.argv[2]];
const SEGONS = Number(process.argv[3] || 15);
const DISPLAY = ":98";
const TEXT = "Bon dia, com estàs avui? Demà plourà a Barcelona.";
const viv = process.env.NAVEGADOR === "vivaldi";
const idDe = (cami) => [...createHash("sha256").update(cami).digest("hex").slice(0, 32)].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join("");
if (!process.env.MG_EXT) execFileSync("python3", [join(ARREL, "eines", "construeix-chromium.py")]);
const xvfb = existsSync("/tmp/.X11-unix/X98") ? null : spawn("Xvfb", [DISPLAY, "-screen", "0", "1366x900x24"], { stdio: "ignore" });
await dorm(1000);

// Escriu el text al quadre d'origen (hi clica abans), i ho torna a provar si no hi és.
async function escriu(c, p) {
  for (let i = 0; i < 4; i++) {
    const b = await c.avalua(p, `(() => { const e = document.querySelector('[data-testid="translator-source-input"] [contenteditable="true"]') || document.querySelector('[contenteditable="true"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + 40, r.y + 30]; })()`);
    if (b) {
      await c.envia("Input.dispatchMouseEvent", { type: "mousePressed", x: b[0], y: b[1], button: "left", clickCount: 1 }, p);
      await c.envia("Input.dispatchMouseEvent", { type: "mouseReleased", x: b[0], y: b[1], button: "left", clickCount: 1 }, p);
      await dorm(400);
      await c.envia("Input.insertText", { text: TEXT }, p);
      await dorm(800);
    }
    if (await c.avalua(p, `(() => { const e = document.querySelector('[data-testid="translator-source-input"]'); return !!e && e.innerText.includes('Bon dia'); })()`)) return true;
    await dorm(2500);
  }
  return false;
}
const desti = (c, p) => c.avalua(p, `(() => { const t = document.querySelector('[data-testid="translator-target-input"]'); return t ? t.innerText.trim().slice(0, 200) : ''; })()`);

async function passada(mode, port) {
  const amb = mode === "amb";
  const perfil = mkdtempSync(join(tmpdir(), "menja-galetes-deepl-"));
  const id = idDe(realpathSync(EXT));
  mkdirSync(join(perfil, "Default"));
  writeFileSync(join(perfil, "Default", "Preferences"), JSON.stringify({ extensions: { ui: { developer_mode: true }, settings: { [id]: { user_scripts_enabled: true } } } }));
  const binari = viv ? realpathSync(execFileSync("sh", ["-c", "command -v vivaldi"]).toString().trim()).replace(/vivaldi$/, "vivaldi-bin") : "google-chrome";
  const nav = spawn(binari, ["--no-first-run", "--no-default-browser-check", ...(viv ? (amb ? [`--load-extension=${EXT}`] : []) : ["--enable-unsafe-extension-debugging"]),
    `--user-data-dir=${perfil}`, `--remote-debugging-port=${port}`, "--window-size=1366,900", "about:blank"],
    { stdio: "ignore", env: { ...process.env, DISPLAY } });
  const r = { mode };
  let c, fons;
  try {
    let v;
    for (let i = 0; i < 60 && !v; i++) { await dorm(500); try { v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch (e) { /* encara no */ } }
    c = await CDP.connecta(v.webSocketDebuggerUrl);
    if (amb) {
      if (!viv) await c.envia("Extensions.loadUnpacked", { path: EXT });
      let sw;
      for (let i = 0; i < 20 && !sw; i++) { await dorm(500); sw = (await c.objectius()).find((t) => t.type === "service_worker" && t.url.includes(id)); }
      fons = await c.connectaA(sw.targetId);
      r.scripts = await c.avalua(fons, "llest.then(() => registrant).then(() => scriptsUsuari)");
      if (process.env.COPIA_PERFIL) {
        const L = execFileSync("sh", ["-c", `ls "${join(homedir(), ".config", "vivaldi", "Default", "Local Extension Settings", ID_BOTIGA)}"/*.log | head -1`]).toString().trim();
        const out = execFileSync("python3", ["-I", join(AQUI, "llegeix-leveldb.py"), L]).toString();
        const dades = {};
        for (const l of out.split("\n")) { const m = /^(secret|epoch|epochLloc|paisIP) = (.*)$/.exec(l); if (m) dades[m[1]] = JSON.parse(m[2]); }
        await c.avalua(fons, `chrome.storage.local.set(${JSON.stringify(dades)}).then(() => chrome.storage.local.get('config')).then(s => chrome.storage.local.set({config: Object.assign(s.config || {}, {copia: Date.now()})}))`);
        await dorm(2500);
        r.disfressa = await c.avalua(fons, "(d => d.nom + ' · ' + (d.gpu && d.gpu.nom) + ' · ' + (d.pantalla ? d.pantalla.w + '×' + d.pantalla.h : ''))(MG.disfressa(cfg, 'deepl.com', null))");
      }
      if (process.env.APAGA) {
        const claus = JSON.stringify(process.env.APAGA.split(","));
        await c.avalua(fons, `chrome.storage.local.get('config').then(s => { const cf = s.config || {}; cf.falseja = Object.assign({}, cf.falseja || {}); for (const k of ${claus}) cf.falseja[k] = false; return chrome.storage.local.set({config: cf}); })`);
        await dorm(1500);
      }
    }
    // La pestanya que s'obre en engegar (al Vivaldi, les noves no responen, i la primera «page» pot ser la interfície).
    const pag = (await c.objectius()).find((t) => t.type === "page" && t.url === "about:blank");
    const p = await c.connectaA(pag.targetId);
    await c.envia("Page.navigate", { url: "https://www.deepl.com/es/translator" }, p);
    await dorm(7000);
    r.escrit = await escriu(c, p);
    await dorm(SEGONS * 1000);
    // Si el web ha passat a «sense disfressa» i s'ha tornat a carregar, el text s'ha perdut: s'hi torna a escriure.
    if (fons) r.realAuto = JSON.parse(await c.avalua(fons, "JSON.stringify(cfg.realAuto)")).includes("deepl.com");
    if (!(await desti(c, p))) {
      r.reescrit = await escriu(c, p);
      await dorm(SEGONS * 1000);
    }
    r.tradueix = await desti(c, p);
    const text = (await c.avalua(p, "document.body.innerText")).replace(/\s+/g, " ");
    r.comprovacio = /Verifique que es un ser humano|Comprobando la seguridad|Verify you are human/i.test(text);
    r.marcCloudflare = (await c.objectius()).some((t) => /challenges\.cloudflare/.test(t.url));
    r.navegador = await c.avalua(p, "navigator.platform + ' · ' + navigator.language + ' · ' + Intl.DateTimeFormat().resolvedOptions().timeZone");
    const png = await c.envia("Page.captureScreenshot", { format: "png" }, p);
    mkdirSync(join(AQUI, "captures"), { recursive: true });
    writeFileSync(join(AQUI, "captures", `deepl-${viv ? "vivaldi" : "chrome"}-${mode}.png`), Buffer.from(png.data, "base64"));
  } catch (e) { r.error = e.message; }
  finally {
    try { if (c) await c.envia("Browser.close").catch(() => {}); } catch (e) { /* res */ }
    nav.kill(); await dorm(800); rmSync(perfil, { recursive: true, force: true });
  }
  console.log(JSON.stringify(r, null, 1));
}

let port = 9450;
for (const m of quines) await passada(m, port++);
if (xvfb) xvfb.kill();
process.exit(0);
