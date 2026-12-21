/* Quiz de Natal: ecrã do telemóvel (jogador). */
(() => {
  "use strict";
  const app = document.getElementById("app");
  const room = new URLSearchParams(location.search).get("r");
  const LS = "quizNatal.player.v1";
  let me = JSON.parse(localStorage.getItem(LS) || "null");
  if (!me || !me.pid) { me = { pid: "p" + Math.random().toString(36).slice(2) + Date.now().toString(36), name: "" }; }
  const saveMe = () => localStorage.setItem(LS, JSON.stringify(me));
  let roster = [], openQ = null, picked = []; // picked: ordem já escolhida, sobrevive a uma quebra de ligação
  let peer = null, conn = null, timerInt = null, retry = null;

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style") el.style.cssText = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const k of kids.flat()) { if (k == null || k === false) continue; el.append(k instanceof Node ? k : document.createTextNode(String(k))); }
    return el;
  }
  const LET = "ABCDEF";
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  (function snow() {
    const s = document.getElementById("snow");
    for (let i = 0; i < 20; i++) s.append(h("div", { class: "flake", style: `left:${Math.random() * 100}vw;font-size:${8 + Math.random() * 14}px;animation-duration:${8 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s` }, "❄"));
  })();

  function show(...kids) {
    clearInterval(timerInt);
    app.replaceChildren(h("div", { class: "pbar" }, h("span", { class: "me" }, me.photo ? h("img", { class: "av", src: me.photo, alt: "" }) : "🎅", " " + (me.name || ""))), h("div", { class: "m" }, ...kids));
  }

  if (!room) { show(h("h1", null, "🎄"), h("div", { class: "txt" }, "Lê o QR code que está na TV para entrar no jogo.")); return; }

  // recorta a selfie ao centro e reduz para ~240px, para viajar depressa até à TV
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement("canvas");
      c.width = c.height = 240;
      c.getContext("2d").drawImage(im, (im.naturalWidth - k) / 2, (im.naturalHeight - k) / 2, k, k, 0, 0, 240, 240);
      return c.toDataURL("image/jpeg", .8);
    } finally { URL.revokeObjectURL(url); }
  }
  function askName() {
    let noPhoto = false;
    const cam = h("input", { type: "file", accept: "image/*", capture: "user", class: "hidden" });
    const pic = h("button", { class: "selfie", onclick: () => cam.click() });
    const drawPic = () => pic.replaceChildren(me.photo ? h("img", { src: me.photo, alt: "A tua foto" }) : h("span", null, "📸", h("small", null, "Tirar selfie")));
    const msg = h("div", { class: "small" });
    const skip = h("button", { class: "link hidden", onclick: () => { noPhoto = true; go(); } }, "Entrar sem foto");
    cam.onchange = async () => {
      if (!cam.files[0]) return;
      try { me.photo = await shrink(cam.files[0]); msg.textContent = "Toca na foto para repetir."; } catch (e) { msg.textContent = "Não consegui ler essa foto. Tenta outra vez."; skip.classList.remove("hidden"); }
      drawPic();
    };
    const inp = h("input", { maxlength: "16", placeholder: "A tua alcunha", value: me.name || "" });
    const go = () => {
      const n = inp.value.trim();
      if (!me.photo && !noPhoto) { msg.textContent = "Falta a selfie! 📸"; skip.classList.remove("hidden"); return; }
      if (!n) { msg.textContent = "Falta a alcunha!"; return inp.focus(); }
      me.name = n; me.room = room; saveMe(); connect();
    };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    drawPic();
    show(h("h1", null, "🎄 Quiz de Natal"), pic, cam, inp, msg, h("button", { class: "btn", onclick: go }, "Entrar"), skip);
  }

  function connecting(txt) { show(h("div", { class: "big" }, "⏳"), h("div", { class: "txt" }, txt || "A ligar à TV…")); }

  // ---------- ligação à TV ----------
  // Só existe uma ligação e uma tentativa de cada vez. Se cair (telemóvel bloqueado, troca de rede),
  // aparece um aviso por cima do ecrã e volta a ligar sozinho.
  let lastRx = 0, joined = false, tries = 0;
  const alive = () => !!(conn && conn.open && joined);
  function banner(txt) {
    let b = document.getElementById("net");
    if (!txt) { if (b) b.remove(); return; }
    if (!b) { b = h("div", { id: "net" }); document.body.append(b); }
    b.textContent = txt;
  }
  function dropConn() { // larga a ligação antes de a fechar, para o "close" dela não pedir outra
    const c = conn; conn = null; joined = false;
    if (c) try { c.close(); } catch (e) {}
  }
  function dropPeer() {
    dropConn();
    const p = peer; peer = null;
    if (p) try { p.destroy(); } catch (e) {}
  }
  function connect() { if (!openQ) connecting(); dial(); }
  function dial() {
    clearTimeout(retry);
    dropPeer();
    const p = peer = new Peer({ debug: 1 });
    p.on("open", () => { if (p === peer && !conn) openConn(); });
    p.on("error", e => {
      if (p !== peer) return;
      console.warn(e.type, e);
      if (alive()) return; // perder o servidor de encontro não afeta quem já está ligado à TV
      retryIn(1500 + Math.min(tries, 5) * 700, e.type === "peer-unavailable" ? "A TV ainda não está pronta. A tentar outra vez…" : "Sem ligação. A tentar outra vez…");
    });
    retry = setTimeout(() => retryIn(300), 12000); // se não entrar em 12 s, recomeça do zero
  }
  function retryIn(ms, msg) {
    dropConn();
    tries++;
    banner(msg || "A voltar a ligar…");
    clearTimeout(retry);
    retry = setTimeout(dial, ms);
  }
  function openConn() {
    const c = conn = peer.connect(room, { reliable: true });
    c.on("open", () => { if (c === conn) c.send({ t: "join", name: me.name, pid: me.pid, photo: me.photo || null }); });
    c.on("data", d => {
      if (c !== conn) return;
      lastRx = Date.now();
      if (!joined) { joined = true; tries = 0; clearTimeout(retry); banner(null); }
      onMsg(d);
    });
    const lost = () => { if (c === conn) retryIn(500); };
    c.on("close", lost);
    c.on("error", lost);
  }
  // sinal de vida de 3 em 3 s: apanha ligações que morreram sem avisar
  const ping = () => send({ t: "ping" });
  setInterval(() => {
    if (document.visibilityState !== "visible" || !alive()) return;
    if (Date.now() - lastRx > 10000) return retryIn(100);
    ping();
  }, 3000);
  function wake() {
    if (document.visibilityState !== "visible" || me.room !== room || !me.name || !peer) return;
    keepAwake();
    if (!alive()) { tries = 0; banner("A voltar a ligar…"); return dial(); }
    const t = Date.now();
    lastRx = t; ping();
    setTimeout(() => { if (alive() && lastRx <= t) retryIn(100); }, 2500);
  }
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  // não deixa o ecrã bloquear durante o jogo (nos telemóveis que o permitem)
  async function keepAwake() { try { await navigator.wakeLock.request("screen"); } catch (e) {} }
  document.addEventListener("click", keepAwake, { once: true });

  function send(m) { if (conn && conn.open) conn.send(m); }

  function onMsg(d) {
    if (!d || typeof d !== "object") return;
    switch (d.t) {
      case "pong": break;
      case "welcome": me.name = d.name; saveMe(); break; // o ecrã certo vem logo a seguir
      case "roster": roster = Array.isArray(d.players) ? d.players : []; break;
      case "mime": mime(d); break;
      case "lobby": show(h("div", { class: "big" }, "✅ Entraste!"), h("div", { class: "txt" }, "À espera que o jogo comece…")); break;
      case "wait":
        if (d.alarm) buzz([200, 100, 200, 100, 500]);
        show(h("div", { class: "res" }, d.end ? "🏆" : d.alarm ? "🚨" : "📺"), h("div", { class: "big" }, "Olha para a TV!"), d.end ? h("div", { class: "txt" }, "Feliz Natal! 🎄") : null);
        break;
      case "question": if (openQ !== d.qid) { buzz(80); picked = []; } openQ = d.qid; question(d); break;
      case "nolie": if (openQ === d.qid) { const e = document.getElementById("liemsg"); if (e) e.textContent = d.why; buzz([60, 60, 60]); } break;
      case "got": if (d.lie) { show(h("div", { class: "big" }, "🤥 Mentira guardada"), h("div", { class: "word" }, d.lie), h("div", { class: "small" }, "Agora faz cara de inocente…")); break; }
        show(h("div", { class: "big" }, d.copy ? "🐒 Copiaste " + d.copy : "🤞 Resposta enviada"), h("div", { class: "small" }, "À espera dos outros…")); break;
    }
  }

  // ---------- ajudas ----------
  function helps(d) {
    const u = d.used || {}, ask = (kind, target) => { send({ t: "help", qid: d.qid, kind, target }); buzz(40); };
    const b = (kind, icon, label, ok, fn) => h("button", { class: "help", disabled: u[kind] || !ok ? "" : null, onclick: fn }, icon, h("small", null, u[kind] ? "Já usaste" : label));
    const box = h("div", { class: "helps" });
    const main = () => box.replaceChildren(...[
      b("fifty", "✂️", "50/50", d.kind === "mc", () => ask("fifty")),
      b("copy", "🐒", "Copiar", roster.length > 0, pick),
      d.dblOn ? b("double", "🎲", "Dobro ou lixo-me", d.kind !== "vote", () => ask("double")) : null].filter(Boolean));
    const pick = () => box.replaceChildren(h("div", { class: "small full" }, "Ficas com a resposta de quem?"),
      ...roster.map(p => h("button", { class: "help", onclick: () => ask("copy", p.id) }, p.photo ? h("img", { class: "av", src: p.photo, alt: "" }) : "🎅", h("small", null, p.name))),
      h("button", { class: "help", onclick: main }, "↩️", h("small", null, "Voltar")));
    main();
    return box;
  }

  // a mímica é gerida na TV; o telemóvel só mostra a palavra a quem a vai fazer
  function mime(d) {
    if (d.role === "mimer" && d.phase !== "done") {
      if (d.phase === "intro") buzz(60);
      return show(h("div", { class: "txt" }, `🤫 Só tu vês isto. Faz a mímica para ${d.guesser}:`), h("div", { class: "word" }, d.word), h("div", { class: "small" }, "Sem falar e sem mostrar o telemóvel!"));
    }
    show(h("div", { class: "res" }, "📺"), h("div", { class: "big" }, "Olha para a TV!"));
  }

  function timerBar(leftMs) {
    const total = Math.max(leftMs, 1), end = Date.now() + leftMs;
    const fill = h("div", { style: "width:100%" });
    setTimeout(() => {
      timerInt = setInterval(() => { const l = Math.max(0, end - Date.now()); fill.style.width = (l / total * 100) + "%"; if (!l) clearInterval(timerInt); }, 100);
    }, 0);
    return h("div", { class: "mbar" }, fill);
  }

  function question(d) {
    const head = [d.dbl ? h("div", { class: "small", style: "color:var(--gold);font-weight:700" }, "🎲 Dobro ou lixo-me ativado!") : null, d.mult > 1 ? h("div", { class: "small", style: "color:var(--gold);font-weight:700" }, `Pontos ×${d.mult}`) : null, h("div", { class: "mq" }, d.q)];
    if (d.kind === "order") return orderQ(d, head);
    if (d.kind === "bluff") return bluffQ(d, head);
    show(...head, h("div", { class: "mopts" }, d.options.map((o, i) => h("button", { class: `mopt c${i % 6}`, disabled: (d.hide || []).includes(i) ? "" : null, onclick: () => { send({ t: "answer", qid: d.qid, value: i }); buzz(30); } }, h("span", { class: "let" }, LET[i]), h("span", null, o)))));
    app.querySelector(".m").append(timerBar(d.leftMs), helps(d));
  }

  let draft = { qid: null, text: "" }; // o que já estava escrito sobrevive a uma quebra de ligação
  function bluffQ(d, head) {
    if (d.phase === "write") {
      if (draft.qid !== d.qid) draft = { qid: d.qid, text: "" };
      const inp = h("textarea", { maxlength: "60", rows: "2", placeholder: "A tua mentira…" });
      inp.value = draft.text;
      inp.addEventListener("input", () => { draft.text = inp.value; });
      const go = () => { const t = inp.value.trim(); if (t) send({ t: "bluff", qid: d.qid, text: t }); };
      show(...head, h("div", { class: "txt" }, "🤥 Inventa uma resposta falsa que pareça verdadeira:"), inp, h("div", { class: "small", id: "liemsg" }, "Se souberes a verdade, não a escrevas!"), h("button", { class: "btn", onclick: go }, "Enganar a família"));
      app.querySelector(".m").append(timerBar(d.leftMs));
      return;
    }
    show(...head, h("div", { class: "small" }, "Qual é a VERDADEIRA?"), h("div", { class: "mopts" }, d.options.map((o, i) => h("button", { class: `mopt c${i % 6}${i === d.own ? " own" : ""}`, disabled: i === d.own ? "" : null, onclick: () => { send({ t: "answer", qid: d.qid, value: i }); buzz(30); } }, h("span", { class: "let" }, LET[i]), h("span", null, o, i === d.own ? h("small", null, " (a tua mentira)") : null)))));
    app.querySelector(".m").append(timerBar(d.leftMs));
  }

  function orderQ(d, head) {
    const list = h("div", { class: "mopts" });
    const status = h("div", { class: "small" }, "Toca pela ordem certa (1º primeiro).");
    const ok = h("button", { class: "btn hidden", onclick: () => send({ t: "answer", qid: d.qid, value: picked.slice() }) }, "Confirmar");
    const reset = h("button", { class: "btn alt hidden", onclick: () => { picked.length = 0; draw(); } }, "Recomeçar");
    function draw() {
      list.replaceChildren(...d.options.map((o, i) => {
        const pos = picked.indexOf(i);
        return h("button", { class: `mopt c${i % 6} ${pos >= 0 ? "picked" : ""}`, onclick: () => { if (pos < 0) { picked.push(i); buzz(20); draw(); } } }, h("span", { class: "let" }, pos >= 0 ? pos + 1 + "º" : "•"), h("span", null, o));
      }));
      ok.classList.toggle("hidden", picked.length !== d.options.length);
      reset.classList.toggle("hidden", !picked.length);
      status.textContent = picked.length ? picked.map((i, k) => `${k + 1}º ${d.options[i]}`).join("  ·  ") : "Toca pela ordem certa (1º primeiro).";
    }
    draw();
    show(...head, status, list, ok, reset);
    app.querySelector(".m").append(timerBar(d.leftMs), helps(d));
  }

  // quem já entrou nesta sala volta direto; numa sala nova pede-se selfie e alcunha
  if (me.name && me.room === room) connect(); else askName();
})();
