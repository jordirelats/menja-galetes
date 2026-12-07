# Menja galetes

Una extensió per al Firefox, el Vivaldi, el Chrome i el Brave que es menja la primera galeta abans que es desi, i et disfressa perquè els webs s'emportin dades falses.

És per a la intimitat: perquè els anunciants i els rastrejadors no et puguin seguir d'un web a l'altre ni d'una visita a l'altra. No és per amagar-se ni per enganyar ningú (vegeu [Què no fa](#què-no-fa)).

## Què fa

**Es menja la primera galeta.** Quan un web et vol posar una galeta de seguiment (`_ga`, `_fbp`, `_gcl_au`, `IDE` i una seixantena més), Menja galetes la reescriu abans que el Firefox la desi, i hi posa un identificador inventat amb la mateixa forma. El web no veu mai el teu identificador de debò, ni la primera vegada. Les galetes de funcionament (la cistella, l'idioma) es queden fins que tanques la pestanya, i aleshores se les menja totes.

**També es menja les galetes que no són galetes**, els altres llocs on un web pot guardar o fer viatjar el teu identificador:
- `localStorage`, `IndexedDB`, la memòria de l'API Cache i els *service workers*, en tancar la pestanya.
- Els identificadors dels enllaços (`fbclid`, `gclid`, `msclkid`, `igshid`, `utm_*`…), que es treuen de l'adreça abans que la pàgina carregui.
- Els ETag: als tercers no se'ls torna, perquè no puguin fer servir la memòria cau com una galeta.
- L'empremta del navegador, amb la disfressa (més avall).

**Et disfressa.** Cada web veu un navegador diferent i coherent: un altre sistema (Windows o Mac), una altra ciutat del mateix país que la teva IP, un altre idioma i una altra zona horària (`Date`, `Intl`, `Temporal`, `toLocale*`), una altra pantalla (i densitat de píxels) i una altra targeta gràfica, i una empremta de canvas (també `OffscreenCanvas` i `readPixels` de WebGL) i d'àudio inventada. Si la IP és d'un país que la disfressa no coneix, l'idioma, l'hora i la ubicació es queden els de debò, perquè no xoquin amb la IP. La disfressa és la mateixa cada vegada que tornes al mateix web, i diferent per a cada web.

La disfressa arriba també als llocs on els webs més espavilats van a buscar el navegador de debò:
- **Els marcs que la pàgina crea** (`iframe`, `window[0]`, `innerHTML`, `window.open`) es disfressen en el moment que es creen, abans que la pàgina els pugui llegir.
- **Els treballadors** (`Worker`, `SharedWorker` i service workers): els que són un fitxer reben la disfressa al començament de l'script mentre baixa, i quan la pàgina fa l'adreça d'un `blob:` de JavaScript, l'adreça ja porta la disfressa al davant del codi. El treballador corre a l'adreça que ha fet la pàgina, encara que després la revoqui (com fa la verificació de Cloudflare).

**IP falses on es pot.** Els scripts que pregunten la IP per WebRTC en reben una de falsa (als candidats, a `toJSON()`, a `getStats()`, i també les IPv6), i les peticions als tercers (els rastrejadors) porten una IP falsa a `X-Forwarded-For`. Al web que visites no la hi poso: ja veu la de debò per la connexió, i si es creu la falsa la fa servir per a coses seves (el país, contra els robots…) i pot deixar de funcionar. Al web de seguiment de GLS, per exemple, la pàgina es quedava en blanc. Aquestes IP surten sempre de l'espai que els proveïdors fan servir per dins (`100.64.0.0/10`): semblen d'una connexió de debò, però no són de ningú, i no poden apuntar cap persona. La IP de la connexió és la real: una extensió no la pot canviar.

**Webs de confiança.** Als que tu tries (per defecte, Google, YouTube, GitHub, Claude, Mozilla i Vivaldi) hi vas sense disfressa, i s'hi queden les seves galetes perquè no et tregui de la sessió. Les de tercers i les de seguiment, en canvi, se les menja igualment. La confiança només compta quan visites el web: si surt dins d'un altre (un vídeo de YouTube en un diari, un reCAPTCHA), és un tercer més.

**Respon els avisos de galetes** (OneTrust, Cookiebot, Didomi, Usercentrics, Sourcepoint i altres): els accepta o els rebutja per tu, com triïs. Un botó qualsevol només el clica si al voltant es parla de galetes, mai si és d'un formulari (podria ser acceptar unes condicions), i als bancs i als governs, mai.

**Es menja els gravadors de sessió.** Hotjar, Microsoft Clarity, FullStory i companyia graven on mous el ratolí, on cliques i què escrius, per mirar-ho després com un vídeo. Menja galetes no els deixa carregar ni enviar res: la sessió que graven és buida.

**Es menja els espies dels correus.** Molts correus de propaganda porten una imatge invisible que avisa qui l'ha obert, quan i des d'on (Mailchimp, SendGrid, Amazon SES, HubSpot…). Si el teu correu web les carrega directament, Menja galetes no les deixa carregar.

**Salta els rebots dels enllaços.** Facebook, Google, LinkedIn, Reddit i altres fan passar els enllaços per un comptador abans d'enviar-te on vols (`l.facebook.com/l.php?u=…`). Si l'enllaç porta el destí a dins, Menja galetes hi va directament i el comptador no se n'assabenta.

**Diu «no venguis les meves dades».** Envia el senyal GPC (`Sec-GPC: 1` i `navigator.globalPrivacyControl`) a tots els webs. A Califòrnia l'han de respectar per llei, i a Europa alguns webs ja ho fan.

**Es menja les galetes velles.** En instal·lar-la, protegeix les galetes que ja tenies, perquè no perdis cap sessió. Quan fa 30 dies que no vas a un web (o 90, o mai, com triïs), se'n menja les galetes. No toca les dels webs de confiança ni les dels bancs i els pagaments.

**T'ensenya el resum de la setmana.** A la finestreta surt quantes galetes s'ha menjat aquesta setmana i de quines empreses eren (Google, Meta, Microsoft…). Cada dilluns t'ho diu amb un avís.

**Pots provar la disfressa.** Des de la finestreta s'obre Cover Your Tracks, una prova de l'EFF que mira si el teu navegador es pot reconèixer. Per comparar, la pots fer també sense disfressa: durant 15 minuts, només en aquella prova.

**Si la disfressa trenca un web**, se la treu sola. Quan un web disfressat es torna a carregar sense parar (la mateixa adreça 5 vegades en 30 segons), durant un dia hi vas amb el navegador de debò i t'avisa. No és per sempre: un web que es recarrega sol (resultats en directe, una càmera) no ha de perdre la disfressa per sempre. Les galetes de seguiment i les de tercers, se les continua menjant.

**Contenidors i finestres privades** (Firefox): cada contenidor té els seus identificadors falsos, i el que es menja en un no toca els altres.

**Si la IP canvia de país** (per exemple, si encens una VPN), es posa una disfressa del país nou i se les menja totes, perquè el web no pugui lligar l'abans i el després. Amb la VPN del Firefox també funciona. Aquesta VPN només fa passar el trànsit dels webs, i no el de les extensions. Per això el país es mira des d'un marc amb `sandbox`, que la VPN tracta com un web.

**«Menja-te-les totes ara».** Des de la finestreta, se les menja totes de cop i es posa una disfressa nova per a aquell web. Mentrestant, un mico (o el que triïs a les opcions, a «Qui se les menja»: l'ós rentador o el bufó, un pallasso medieval) entra saltant a la pàgina, agafa les galetes amb les mans (porten el nom de les galetes de seguiment que s'ha menjat d'aquell web) i se les menja a mossegades: en salten trossos, li cauen molles de la boca i es queden per terra. N'atrapa una al vol, diu «Tinc gana… no n'hi ha més?» i se'n va. Si el sistema demana menys moviment, només surt la bombolla.

## Què no fa

- **No et deixa fer-te passar per ningú.** La disfressa la inventa l'extensió, a l'atzar i diferent per a cada web. No es pot triar ni importar una disfressa, una empremta, una IP ni unes galetes, i no s'hi afegirà mai: és el que necessita qui vol suplantar la identitat d'una altra persona.
- **No amaga la IP de la connexió.** Quan hi ha un delicte, la policia demana la IP al web i el proveïdor d'internet diu de qui és. Menja galetes no ho impedeix, a propòsit.
- **No toca els comptes.** Si entres en un compte, el web sap qui ets.
- **Qualsevol banc, pagament o govern del món, amb la identitat real.** Els seus sistemes contra el frau han de funcionar, i això no es pot treure. Es reconeixen de quatre maneres:
  1. Pel nom del web: `.gov`, `.gob.xx`, `.gouv.xx`, `.go.jp`, `admin.ch`…, noms amb *bank*, *banc*, *banque*, *caixa*, *caja*, *Sparkasse*…, les marques dels bancs grans i una llista fixa (PayPal, Stripe, Redsys, Bizum, `gencat.cat`, `canada.ca`, `bund.de`…).
  2. Pel certificat del web: si l'organització és un banc, una entitat financera o una administració («Banco…», «Credit Union», «Ministerio…», «Government…»), el web es torna a demanar sense disfressa abans que es vegi.
  3. Pels sistemes contra el frau i de verificació d'identitat (ThreatMetrix, iovation, BioCatch, Forter, SEON, Onfido, Jumio, Veriff…): si una pàgina en carrega un, el web passa a anar sense disfressa.
  4. Per les pàgines amb contrasenya o targeta: el primer cop que un web en demana una (el web mateix, no un anunci d'un altre web que hi surti), passa a anar sense disfressa. Així els sistemes contra el frau i contra els comptes robats (i contra qui torna amb un altre compte després que l'hagin expulsat) continuen funcionant.
- **Els webs amb la comprovació d'humà de Cloudflare (Turnstile), també.** Si un web normal la fa servir (DeepL, per exemple), passa a anar sense disfressa i es torna a carregar: amb la disfressa, la comprovació podia no passar mai. La pàgina sencera de verificació de Cloudflare («Just a moment…») és diferent: hi va disfressat, perquè el permís que en surt va lligat al navegador que veu, i així passa.
- **Les xarxes socials, la missatgeria, les cites i les plataformes on hi ha menors, també amb la identitat real.** Instagram, TikTok, WhatsApp, Discord, Tinder, Roblox i la resta: és on passen l'assetjament i l'abús, i els seus sistemes contra els comptes falsos i contra qui torna després que l'expulsin han de funcionar.
- **Però als bancs, als governs i a les xarxes, les galetes de tercers se les menja.** Les que hi posen Google, Facebook o els anunciants (també `_ga` i companyia) es canvien per falses i desapareixen en tancar la pestanya. Les del mateix banc (la sessió) i les dels pagaments i dels sistemes contra el frau no es toquen.
- **No s'amaga.** Un web atent pot notar que fas servir alguna cosa així.

## Com instal·lar-la

A la pàgina de [versions](https://github.com/jordirelats/menja-galetes/releases) hi ha dos paquets a punt, que serveixen per a Linux, Windows i Mac:
- `menja-galetes-firefox-….zip`, per al Firefox.
- `menja-galetes-chromium-….zip`, per al Chrome, el Vivaldi, el Brave i l'Edge.

Si en fas servir un, salta't el pas de muntar-la, i on diu «la carpeta», tria la que surt en descomprimir el paquet (a Windows: botó dret → «Extreu-ho tot»). Al Firefox, pots triar el ZIP tal qual.

Per fer-los: `python3 eines/fes-paquets.py` (els deixa a `construit/paquets/`).

### Al Firefox

Mentre no estigui signada per Mozilla, s'instal·la com a complement temporal (s'esborra en tancar el Firefox):

1. Obre `about:debugging#/runtime/this-firefox`.
2. Clica «Carrega un complement temporal…» i tria `extensio/manifest.json`.

Cal el Firefox 140 o més nou.

### Al Firefox d'Android

És la mateixa extensió que la del Firefox d'ordinador. Quan Mozilla la publiqui per a Android, s'instal·larà des de la seva pàgina a addons.mozilla.org, i es fa servir des del menú ⋮ → Extensions → Menja galetes. Al mòbil:
- **La disfressa és un altre mòbil Android**, del mateix país que la IP, amb una altra versió d'Android, una altra targeta gràfica i un altre nombre de nuclis. Si fes veure que és un ordinador, el web enviaria la versió d'ordinador i la pantalla tàctil el delataria.
- **La mida de la pantalla es queda la de debò.** Al mòbil, la pàgina fa l'ample de la pantalla, i el web veuria que no lliguen.
- **La finestreta i les opcions ocupen tota la pantalla**, i el personatge que se les menja és més gros.
- **No hi ha contenidors.**

Al Firefox de l'iPhone no es pot: no admet extensions.

### Al Vivaldi, el Chrome i el Brave

1. Munta-la: `python3 eines/construeix-chromium.py` (la deixa a `construit/menja-galetes-chromium/`).
2. Obre `vivaldi://extensions` (o `chrome://extensions`) i activa el **mode de desenvolupador**.
3. Clica «Carrega l'extensió desempaquetada» i tria la carpeta `construit/menja-galetes-chromium`.
4. Obre els **detalls** de Menja galetes i activa **«Permet els scripts d'usuari»**. Sense això no et pot disfressar (les galetes, se les menja igualment).
   Quan la instal·les, si no el té, s'obre una pàgina de benvinguda amb el botó «Obre els detalls», que es posa verda sola quan l'actives. Mentre falti, la icona porta un «!» i la finestreta t'ho recorda.
   Si ja és activat i la finestreta continua dient que falta, desactiva'l i torna'l a activar (o reinicia el navegador). Al Vivaldi passa de vegades després d'una actualització de la botiga: l'extensió es torna a carregar sola un cop per provar d'arreglar-ho, i la finestreta ensenya què diu el navegador.

Instal·lada així, s'hi queda encara que tanquis el navegador. Si la tornes a muntar, clica el botó de tornar a carregar de l'extensió.

Al Chromium, l'extensió fa el mateix que al Firefox, amb aquestes diferències:
- **Les galetes de tercers no es desen mai** (s'eliminen a la xarxa), perquè el Chromium les comparteix entre tots els webs. Les dels bancs, pagaments i sistemes contra el frau sí.
- **Les galetes de seguiment que el web posa per capçalera es canvien per falses just després de desar-se**, no abans: el Chromium no deixa reescriure-les. Les que es posen per JavaScript (la majoria: `_ga`, `_fbp`…) sí que es canvien abans.
- **Els treballadors de fitxer i els service workers no es disfressen**; els que crea la pàgina mateixa (des d'un `blob:`), sí.
- **No es reconeixen els bancs pel certificat** (el Chromium no el deixa llegir). Es reconeixen pel nom, pels sistemes contra el frau i per les pàgines amb contrasenya o targeta.
- **La disfressa de les capçaleres va per pestanya**: la primera petició d'un web nou pot sortir amb la del web anterior. La de la pàgina sí que hi és des del principi.

## Com està feta

- `extensio/fons.js`: reescriu les `Set-Cookie` abans que es desin (`webRequest` bloquejant, que el Firefox manté a Manifest V2), posa la disfressa a les capçaleres i se les menja quan tanques la pestanya.
- `extensio/lib/pagina.js`: el codi que va a cada pàgina a `document_start`, abans que cap script del web. Toca els objectes de la pàgina amb les Xray del Firefox (`wrappedJSObject`, `exportFunction`).
- `extensio/lib/comu.js`: les peces comunes (llocs, galetes de seguiment, països i disfresses).
- `extensio/sonda/`: la consulta del país (el trace de Cloudflare), des d'un marc amb `sandbox`. La VPN del Firefox (IP Protection) deixa fora les peticions de les extensions però no les dels marcs amb `sandbox`. Així, la disfressa és del país que veuen els webs.
- `extensio/lib/monstre.js`: el mico, l'ós rentador i el bufó (`MG_personatges()`; per afegir-ne un, n'hi ha prou amb el dibuix). Es posa a la pàgina només quan cliques «Menja-te-les totes ara», dins d'una *shadow root* tancada i amb `element.animate()`, perquè ni els estils ni la CSP del web el puguin tocar.
- `chromium/`: la versió per al Vivaldi, el Chrome i el Brave (Manifest V3). `fons.js` és un *service worker* que fa servir `declarativeNetRequest`, `userScripts` i `cookies`; `pagina.js` és el codi de pàgina (al món MAIN); `contingut.js` respon els avisos i detecta les pàgines amb contrasenya. La finestreta, les opcions i `lib/comu.js` són els mateixos del Firefox: `eines/construeix-chromium.py` ho ajunta tot.
- `proves/prova.py`: obre un Firefox a part, sense finestra, amb un perfil temporal, i fa 162 proves contra un servidor local. Només fa servir Python i el protocol Marionette del Firefox: `python3 proves/prova.py`.
- `proves/prova-chromium.mjs`: el mateix amb un Vivaldi a part (88 proves), controlat amb el protocol DevTools des del Node: `node proves/prova-chromium.mjs`. Amb `NAVEGADOR=chrome`, les fa amb el Google Chrome (que, des de la versió 137, s'hi carrega amb l'ordre `Extensions.loadUnpacked` del protocol).
- `proves/prova-actualitzacio.mjs`: què fa la versió del Chromium quan s'actualitza (14 proves). Fa una còpia de l'extensió, li canvia el número de versió i la torna a carregar, una vegada amb el permís i una sense: `node proves/prova-actualitzacio.mjs` (també amb `NAVEGADOR=chrome`). `proves/prova-benvinguda.mjs` prova la pàgina de benvinguda (14).
- `proves/prova-android.py`: les proves del Firefox d'Android (38), en un mòbil virtual de l'emulador d'Android, amb el Firefox oficial de Mozilla. També es controla amb Marionette, que el Firefox d'Android obre si un fitxer de configuració de GeckoView ho demana.

Si un web no va bé amb l'extensió, `node proves/diagnostica.mjs <adreça>` l'obre en un Vivaldi a part (o en un Chrome, amb `NAVEGADOR=chrome`), sense l'extensió i amb, i compara les recàrregues, els errors, les peticions que fallen i les respostes amb error. `APAGA=ipCapcaleres,idioma…` apaga parts de la disfressa per trobar quina el fa fallar, i `MOSTRA=<tros d'adreça>` ensenya què envia i què respon una petició.

Si un web amb la casella de Cloudflare no deixa passar, `node proves/diagnostica-deepl.mjs` mostra com es fa per a DeepL: obre el traductor en un Chrome o un Vivaldi amb finestra (dins d'un Xvfb), sense l'extensió i amb, hi escriu un text i diu si tradueix, si surt la comprovació i si el web ha passat a anar sense disfressa. No clica mai la casella.

Per veure què té desat l'extensió en un Vivaldi o un Chrome sense obrir-lo, `python3 proves/llegeix-leveldb.py <fitxer .log> [clau]` llegeix les seves bases de dades (l'emmagatzematge de l'extensió, a `Local Extension Settings/<id>/`, i el codi de pàgina registrat, a `Extension Scripts/`).

Si un web amb la verificació de Cloudflare («Just a moment…») no et deixa passar, `python3 proves/diagnostica-cloudflare.py <adreça>` l'obre en un Firefox a part, sense l'extensió i amb, i diu si passa. No fa servir Marionette, perquè Cloudflare no deixa passar els navegadors controlats.

## Publicar una versió

Les versions es publiquen des de l'ordinador, sense obrir les botigues:
- `python3 eines/publica-mozilla.py <paquet-firefox.zip>` la puja a addons.mozilla.org i l'envia a revisió, amb les notes de `publicacio/firefox-<versió>.md`. Fa servir una clau de l'API del compte de Mozilla de l'autor.
- `python3 eines/publica-chrome.py <paquet-chromium.zip>` la puja a la Chrome Web Store i l'envia a revisió. Fa servir un compte de servei de Google Cloud lligat a la consola de la botiga.
- Totes dues tenen `estat`, que diu en quin punt és cada versió.

Les claus són a `~/.config/menja-galetes/`, que només pot llegir l'usuari, i no van mai al dipòsit.

## Llicència

Tots els drets reservats. Pots instal·lar-la i fer-la servir, i llegir-ne el codi, però no modificar-la ni distribuir-ne versions modificades sense permís per escrit de l'autor. Vegeu [LICENSE](LICENSE).
