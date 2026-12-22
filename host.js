/* Quiz de Natal: ecrã da TV (anfitrião).
   Liga-se aos telemóveis por WebRTC (PeerJS). Guarda o progresso no localStorage
   para sobreviver a um refresh acidental. */
(() => {
  "use strict";
  const LS_KEY = "quizNatal.host.v1";
  const app = document.getElementById("app");
  const nextBtn = document.getElementById("nextBtn");
  const hint = document.getElementById("hint");

  // ---------- util ----------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style") el.style.cssText = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const k of kids.flat()) {
      if (k == null || k === false) continue;
      el.append(k instanceof Node ? k : document.createTextNode(String(k)));
    }
    return el;
  }
  const LET = "ABCDEF";
  const fmt = n => (Math.round(n * 100) / 100).toString().replace(".", ",");
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");

  const { ic } = ART;
  ART.dress(34);

  // ---------- som ----------
  const beep = () => MUSICA.fx("respondeu");
  const ding = () => MUSICA.fx("tcharam");

  const UNLOCK_MS = 7000;
  let unlockAt = 0;

  // ---------- estado ----------
  let S = null;          // estado persistente
  let images = {};       // nome do ficheiro -> objectURL
  const conns = {};      // pid -> DataConnection
  let peer = null, tick = null;

  // fotos que vêm dentro do próprio quiz.json: guardam-se à parte, uma só vez
  const IMG_KEY = "quizNatal.host.images";
  function takeImages(quiz) {
    const own = quiz.images || {};
    delete quiz.images;
    for (const [k, v] of Object.entries(own)) if (/^data:image\//.test(v)) images[k] = images[k] || v;
    try { localStorage.setItem(IMG_KEY, JSON.stringify(own)); } catch (e) { localStorage.removeItem(IMG_KEY); }
  }
  const missingImages = quiz => [...new Set(quiz.rounds.flatMap(r => (r.questions || []).flatMap(q => [q.image, q.imageReveal])).filter(n => n && !n.startsWith("demo:") && !images[n] && !/^https?:/.test(n)))];

  function save() {
    if (!S) return;
    const copy = { ...S, players: S.players.map(p => ({ ...p, connected: false })) };
    try { localStorage.setItem(LS_KEY, JSON.stringify(copy)); } catch (e) {}
  }

  function buildSteps(quiz) {
    const steps = window.HOWTO.map((_, n) => ({ kind: "howto", n }));
    quiz.rounds.forEach((r, ri) => {
      steps.push({ kind: "round", ri });
      if (r.type === "mime") {
        steps.push({ kind: "mime", ri, pi: 0 }, { kind: "mime", ri, pi: 1 }, { kind: "rank", ri, end: true });
        return;
      }
      r.questions.forEach((q, qi) => {
        const lastQ = qi === r.questions.length - 1;
        steps.push({ kind: "q", ri, qi });
        // depois da última pergunta do jogo vai-se direto ao pódio final, para manter o suspense
        if (!(lastQ && ri === quiz.rounds.length - 1)) steps.push({ kind: "rank", ri, end: lastQ });
      });
    });
    steps.push({ kind: "final" });
    // a ajuda secreta revela-se quando faltam 5 perguntas
    const qs = steps.map((x, i) => x.kind === "q" ? i : -1).filter(i => i >= 0);
    if (qs.length > 5) steps.splice(qs[qs.length - 5], 0, { kind: "unlock" });
    return steps;
  }

  function validate(quiz) {
    const errs = [];
    if (!quiz || !Array.isArray(quiz.rounds) || !quiz.rounds.length) return ["O ficheiro não tem 'rounds'."];
    quiz.rounds.forEach((r, ri) => {
      if (r.type === "mime") { if (!Array.isArray(r.words) || r.words.length < 2) errs.push(`Ronda ${ri + 1}: a mímica precisa de 'words'.`); return; }
      if (!Array.isArray(r.questions)) { errs.push(`Ronda ${ri + 1}: falta 'questions'.`); return; }
      r.questions.forEach((q, qi) => {
        const at = `Ronda ${ri + 1}, pergunta ${qi + 1}`;
        if (!q.q) errs.push(`${at}: falta o texto 'q'.`);
        const t = q.type || "mc";
        if (t === "mc" || t === "zoom") {
          if (!Array.isArray(q.options) || q.options.length < 2) errs.push(`${at}: precisa de 'options'.`);
          else if (!(q.answer >= 0 && q.answer < q.options.length)) errs.push(`${at}: 'answer' tem de ser o índice (0 = primeira opção).`);
          if (t === "zoom" && !q.image) errs.push(`${at}: falta 'image'.`);
        } else if (t === "order") {
          if (!Array.isArray(q.items) || q.items.length < 2) errs.push(`${at}: precisa de 'items'.`);
        } else if (t === "bluff") {
          if (typeof q.answer !== "string" || !q.answer.trim()) errs.push(`${at}: 'answer' tem de ser o texto verdadeiro.`);
        } else if (t !== "vote") errs.push(`${at}: tipo '${t}' desconhecido.`);
      });
    });
    return errs;
  }

  function newGame(quiz) {
    const old = S;
    S = {
      room: (old && old.room) || "natal-" + rid(6),
      quiz,
      steps: buildSteps(quiz),
      step: -1,             // -1 = lobby
      players: old ? old.players.map(p => ({ ...p, score: 0, used: {} })) : [],
      cur: null,            // pergunta em curso
      last: null,           // posições e ganhos para o ecrã de ranking
      mime: null,           // mímica em curso
      usedWords: []
    };
    save();
  }

  // ---------- rede ----------
  function startPeer() {
    if (peer) return;
    peer = new Peer(S.room, { debug: 1 });
    peer.on("open", () => render());
    peer.on("connection", c => {
      c.on("data", d => onData(c, d));
      c.on("close", () => { const p = S.players.find(p => conns[p.pid] === c); if (p) { p.connected = false; delete conns[p.pid]; render(true); } });
    });
    // perder o servidor de encontro não corta quem está a jogar, mas sem ele ninguém volta a entrar
    const mine = peer;
    peer.on("disconnected", () => setTimeout(() => { if (peer === mine && !mine.destroyed && mine.disconnected) try { mine.reconnect(); } catch (e) {} }, 1500));
    peer.on("error", e => {
      console.warn("peer error", e.type, e);
      if (e.type === "unavailable-id") { // refresh: o id antigo ainda está preso no servidor
        peer.destroy(); peer = null; setTimeout(startPeer, 3000);
      }
    });
  }
  function send(pid, msg) { const c = conns[pid]; if (c && c.open) try { c.send(msg); } catch (e) {} }
  function broadcast(fn) { S.players.forEach(p => send(p.pid, typeof fn === "function" ? fn(p) : fn)); }

  function onData(c, d) {
    if (!d || typeof d !== "object") return;
    if (d.t === "ping") { if (c.open) c.send({ t: "pong" }); return; }
    if (d.t === "join") {
      const name = String(d.name || "").trim().slice(0, 16) || "Jogador";
      const pid = String(d.pid || "").slice(0, 40);
      if (!pid) return;
      let p = S.players.find(p => p.pid === pid);
      if (!p) { p = { pid, id: rid(6), name, score: 0, used: {} }; S.players.push(p); MUSICA.fx("entrou"); }
      else p.name = name;
      if (typeof d.photo === "string" && d.photo.length < 150000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.photo)) p.photo = d.photo;
      const before = conns[pid];
      p.connected = true; conns[pid] = c;
      if (before && before !== c) try { before.close(); } catch (e) {} // o mesmo telemóvel voltou: a ligação antiga já não serve
      save();
      send(pid, { t: "welcome", name: p.name });
      broadcast(q => ({ t: "roster", players: S.players.filter(o => o !== q).map(o => ({ id: o.id, name: o.name, photo: o.photo || null })) }));
      syncPlayer(p);
      render(true);
    } else if (d.t === "answer") {
      const p = S.players.find(p => conns[p.pid] === c);
      const cur = S.cur;
      if (!p || !cur || cur.closed || d.qid !== cur.qid || cur.answers[p.pid]) return;
      if (!validAnswer(cur, d.value) || (cur.by && cur.by[d.value] === p.pid)) return;
      registerAnswer(p, { v: d.value, ms: Date.now() - cur.startedAt });
    } else if (d.t === "bluff") {
      const p = S.players.find(p => conns[p.pid] === c);
      if (p) takeLie(p, d);
    } else if (d.t === "help") {
      const p = S.players.find(p => conns[p.pid] === c);
      if (p) useHelp(p, d);
    }
  }

  function validAnswer(cur, v) {
    const n = cur.options.length;
    if (cur.phase === "write") return false;
    if (cur.type === "order") return Array.isArray(v) && v.length === n && new Set(v).size === n && v.every(i => Number.isInteger(i) && i >= 0 && i < n);
    return Number.isInteger(v) && v >= 0 && v < n;
  }
  function registerAnswer(p, a) {
    const cur = S.cur;
    cur.answers[p.pid] = a;
    save();
    send(p.pid, { t: "got", copy: a.copy ? S.players.find(o => o.pid === a.copy).name : null });
    beep();
    updateAnswered();
    if (S.players.filter(p => p.connected).every(p => cur.answers[p.pid])) closeQuestion();
  }

  // ---------- ajudas (cada uma 1x por jogo) ----------
  function useHelp(p, d) {
    const cur = S.cur;
    p.used = p.used || {};
    if (!cur || cur.closed || d.qid !== cur.qid || cur.answers[p.pid] || p.used[d.kind] || cur.type === "bluff") return;
    const isMc = cur.type === "mc" || cur.type === "zoom";
    if (d.kind === "fifty" && isMc) {
      const ans = Q().answer, wrong = shuffle(cur.options.map((_, i) => i).filter(i => i !== ans));
      cur.fifty[p.pid] = wrong.slice(1); // fica a certa e uma errada
    } else if (d.kind === "double" && cur.type !== "vote" && doubleOn()) {
      cur.dbl[p.pid] = true;
    } else if (d.kind === "copy") {
      const o = S.players.find(o => o.id === d.target && o !== p);
      if (!o) return;
      p.used.copy = true;
      registerAnswer(p, { copy: o.pid, ms: Date.now() - cur.startedAt });
      return;
    } else return;
    p.used[d.kind] = true;
    save();
    MUSICA.fx("ajuda");
    send(p.pid, questionMsg(p));
    updateAnswered();
  }
  const doubleOn = () => S.step > S.steps.findIndex(x => x.kind === "unlock");
  // segue a cópia até uma resposta verdadeira; se andarem a copiar-se em círculo, ninguém respondeu
  function resolve(pid) {
    const seen = new Set();
    let a = S.cur.answers[pid];
    while (a && a.copy) { if (seen.has(a.copy)) return null; seen.add(a.copy); a = S.cur.answers[a.copy]; }
    return a || null;
  }

  // estado atual para um telemóvel que (re)entra
  function syncPlayer(p) {
    const st = S.steps[S.step];
    if (S.step < 0) send(p.pid, { t: "lobby" });
    else if (st.kind === "q" && S.cur && !S.cur.closed) {
      if (S.cur.answers[p.pid] || (S.cur.phase === "write" && S.cur.lies[p.pid])) send(p.pid, { t: "got" });
      else send(p.pid, questionMsg(p));
    } else if (st.kind === "mime" && S.mime) send(p.pid, mimeMsg(p));
    else send(p.pid, { t: "wait" });
  }

  // ---------- perguntas ----------
  const Q = () => { const st = S.steps[S.step]; return S.quiz.rounds[st.ri].questions[st.qi]; };
  const R = () => S.quiz.rounds[S.steps[S.step].ri];
  const WRITE_TIME = 60; // segundos para inventar uma mentira
  const qTime = q => (q.type === "bluff" && S.cur && S.cur.phase === "write") ? (q.writeTime || WRITE_TIME) : q.time || S.quiz.time || 30;
  const bonusTime = q => q.bonusTime || S.quiz.bonusTime || 15;

  function startQuestion() {
    const q = Q(), type = q.type || "mc";
    let options, perm = null;
    if (type === "order") { perm = shuffle(q.items.map((_, i) => i)); options = perm.map(i => q.items[i].text); }
    else if (type === "vote") options = q.options || S.players.map(p => p.name);
    else options = q.options || [];
    S.cur = { qid: rid(5), type, options, perm, answers: {}, startedAt: Date.now(), closed: false, results: null, fifty: {}, dbl: {} };
    if (type === "bluff") { S.cur.phase = "write"; S.cur.lies = {}; }
    save();
    broadcast(p => questionMsg(p));
  }

  // ---------- "Engana a família": primeiro inventam-se mentiras, depois procura-se a verdade ----------
  const norm = t => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "").replace(/^(os?|as?|uma?|n[oa]s?|de|com)(?=.{4})/, "");
  function takeLie(p, d) {
    const cur = S.cur;
    if (!cur || cur.type !== "bluff" || cur.phase !== "write" || cur.closed || d.qid !== cur.qid || cur.lies[p.pid]) return;
    const text = String(d.text || "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (!norm(text)) return;
    const lie = norm(text), tru = norm(Q().answer); // apanha também "vassoura" por "vassouras" e "teias" por "teias de aranha"
    if (lie === tru || (Math.min(lie.length, tru.length) >= 5 && (tru.includes(lie) || lie.includes(tru)))) return send(p.pid, { t: "nolie", qid: cur.qid, why: "Essa está demasiado perto da verdade! Inventa outra." });
    if (Object.values(cur.lies).some(o => norm(o) === norm(text))) return send(p.pid, { t: "nolie", qid: cur.qid, why: "Alguém já inventou essa! Tenta outra." });
    cur.lies[p.pid] = text;
    save();
    send(p.pid, { t: "got", lie: text });
    beep();
    updateAnswered();
    if (S.players.filter(p => p.connected).every(p => cur.lies[p.pid])) startPick();
  }
  function startPick() {
    const cur = S.cur, q = Q();
    if (!cur || cur.phase !== "write") return;
    const list = Object.entries(cur.lies).map(([by, text]) => ({ by, text }));
    // se alguém não inventou nada, entram mentiras de reserva para haver sempre escolha
    for (const text of shuffle(q.fillers || [])) if (list.length < Math.max(3, S.players.length) && !list.some(o => norm(o.text) === norm(text))) list.push({ by: null, text });
    list.push({ by: "truth", text: q.answer });
    const opts = shuffle(list);
    cur.phase = "pick";
    cur.options = opts.map(o => o.text);
    cur.by = opts.map(o => o.by);
    cur.startedAt = Date.now();
    save();
    ding();
    broadcast(p => questionMsg(p));
    render();
  }
  function questionMsg(p) {
    const q = Q(), cur = S.cur;
    const left = Math.max(0, qTime(q) * 1000 - (Date.now() - cur.startedAt));
    if (cur.type === "bluff") return { t: "question", qid: cur.qid, kind: "bluff", phase: cur.phase, q: q.q, options: cur.options, leftMs: left, own: cur.by ? cur.by.indexOf(p.pid) : -1 };
    return { t: "question", qid: cur.qid, kind: cur.type === "zoom" ? "mc" : cur.type, q: q.q, options: cur.options, leftMs: left, mult: R().multiplier || 1, about: q.about || null, hide: cur.fifty[p.pid] || [], dbl: !!cur.dbl[p.pid], used: p.used || {}, dblOn: doubleOn() };
  }

  function closeQuestion() {
    const cur = S.cur; if (!cur || cur.closed) return;
    if (cur.phase === "write") return startPick(); // acabou o tempo de inventar
    cur.closed = true;
    const q = Q(), mult = R().multiplier || 1;
    const base = q.points ?? S.quiz.points ?? 1, bon = q.bonus ?? S.quiz.bonus ?? 0.5;
    let winners = null;
    const eff = {};
    S.players.forEach(p => { eff[p.pid] = resolve(p.pid); });
    cur.eff = eff;
    S.last = { ranks: ranksNow(), gains: {} };
    if (cur.type === "vote") {
      const counts = cur.options.map(() => 0);
      Object.values(eff).forEach(a => { if (a && counts[a.v] != null) counts[a.v]++; });
      const max = Math.max(0, ...counts);
      winners = max > 0 ? counts.map((c, i) => c === max ? i : -1).filter(i => i >= 0) : [];
      cur.counts = counts; cur.winners = winners;
    }
    cur.results = {};
    S.players.forEach(p => {
      const raw = cur.answers[p.pid], a = eff[p.pid];
      let ok = false;
      if (a) {
        if (cur.type === "order") ok = Array.isArray(a.v) && a.v.length === cur.perm.length && a.v.every((si, k) => cur.perm[si] === k);
        else if (cur.type === "vote") ok = winners.includes(a.v);
        else if (cur.type === "bluff") ok = cur.by[a.v] === "truth";
        else ok = a.v === q.answer;
      }
      let pts = 0;
      if (ok) pts = (base + (cur.type !== "vote" && cur.type !== "bluff" && raw.ms <= bonusTime(q) * 1000 ? bon : 0)) * mult;
      if (cur.dbl[p.pid]) pts = ok ? pts * 2 : -Math.min(base * mult, p.score); // tudo ou nada, sem ir abaixo de zero
      const fooled = cur.type === "bluff" ? S.players.filter(o => eff[o.pid] && cur.by[eff[o.pid].v] === p.pid).length : 0;
      pts += fooled * mult; // 1 ponto por cada pessoa enganada
      p.score += pts;
      S.last.gains[p.pid] = pts;
      cur.results[p.pid] = { ok, pts, fooled, ms: raw ? raw.ms : null, answered: !!raw, copy: raw && raw.copy ? S.players.find(o => o.pid === raw.copy).name : null, dbl: !!cur.dbl[p.pid] };
    });
    save();
    ding();
    broadcast({ t: "wait" });
    render();
  }

  function ranksNow() { return Object.fromEntries(S.players.map(p => [p.pid, rankOf(p)])); }
  function rankOf(p) { return S.players.filter(o => o.score > p.score).length + 1; }

  // ---------- mímica ----------
  function startMime(st) {
    const r = S.quiz.rounds[st.ri];
    if (st.pi === 0 || !S.pairs) {
      const o = S.players.slice().sort((a, b) => b.score - a.score);
      S.pairs = [];
      for (let i = 0; i < Math.floor(o.length / 2); i++) S.pairs.push([o[i].pid, o[o.length - 1 - i].pid]);
      S.last = { ranks: ranksNow(), gains: {} };
    }
    const pair = S.pairs[st.pi];
    if (!pair) { S.mime = null; return false; }
    const free = r.words.filter(w => !S.usedWords.includes(w));
    const word = shuffle(free.length ? free : r.words)[0];
    S.usedWords.push(word);
    S.mime = { key: rid(5), mimer: pair[0], guesser: pair[1], word, phase: "intro", ok: null, time: r.time || 30, pts: r.points || 2 };
    broadcast(p => mimeMsg(p));
    return true;
  }
  const P = pid => S.players.find(p => p.pid === pid);
  function mimeMsg(p) {
    const m = S.mime, base = { t: "mime", key: m.key, phase: m.phase, mimer: P(m.mimer).name, guesser: P(m.guesser).name, ok: m.ok };
    if (p.pid === m.mimer) return { ...base, role: "mimer", word: m.word };
    return { ...base, role: p.pid === m.guesser ? "guesser" : "watch" };
  }
  function mimePhase(phase) {
    S.mime.phase = phase;
    if (phase === "run") S.mime.startedAt = Date.now();
    save(); broadcast(p => mimeMsg(p)); render();
  }
  function finishMime(ok) {
    const m = S.mime; if (!m || m.phase === "done" || m.phase === "intro") return;
    m.ok = ok;
    if (ok) [m.mimer, m.guesser].forEach(pid => { P(pid).score += m.pts; S.last.gains[pid] = (S.last.gains[pid] || 0) + m.pts; });
    if (ok) ding(); else MUSICA.fx("vergonha");
    mimePhase("done");
  }

  // ---------- navegação ----------
  function next() {
    if (!S) return;
    if (S.step >= 0) {
      const st = S.steps[S.step];
      if (st.kind === "q" && S.cur && !S.cur.closed) { closeQuestion(); return; }
      if (st.kind === "final") return;
      if (st.kind === "unlock" && Date.now() - unlockAt < UNLOCK_MS) { unlockAt = 0; MUSICA.cutFx(); render(); return; } // 1.º toque salta a animação
      if (st.kind === "mime" && S.mime && S.mime.phase !== "done") {
        if (S.mime.phase === "intro") mimePhase("run");
        else if (S.mime.phase === "run") mimePhase("judge");
        else finishMime(false);
        return;
      }
    } else if (!S.players.length && !confirm("Ainda não entrou ninguém. Começar mesmo assim?")) return;
    S.step++;
    S.cur = null;
    S.mime = null;
    const st = S.steps[S.step];
    if (st.kind === "q") startQuestion();
    else if (st.kind === "mime") { if (!startMime(st)) return next(); }
    else if (st.kind === "rank") { /* os telemóveis já mostram o resultado e a posição */ }
    else if (st.kind === "final") { MUSICA.fx("suspense"); broadcast({ t: "wait", end: true }); }
    else if (st.kind === "unlock") { unlockAt = Date.now(); broadcast({ t: "wait", alarm: true }); MUSICA.fx("tambores"); }
    else broadcast({ t: "wait" });
    save();
    render();
  }

  document.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT") return;
    if (e.key === " " || e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); next(); }
    else if (e.key === "m" || e.key === "M") MUSICA.cycle();
    else if (e.key === "f" || e.key === "F") { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
  });
  nextBtn.onclick = next;
  const sndBtn = document.getElementById("sndBtn");
  function drawSnd(l) { sndBtn.replaceChildren(ic({ alto: "som", baixo: "sombaixo", mudo: "semsom" }[l])); sndBtn.title = sndBtn.ariaLabel = { alto: "Som alto", baixo: "Som baixo", mudo: "Sem som" }[l]; }
  sndBtn.onclick = () => { MUSICA.cycle(); sndBtn.blur(); };
  MUSICA.onLevel(drawSnd); drawSnd(MUSICA.level);

  // ---------- ecrãs ----------
  function playUrl() {
    const u = new URL("play.html", location.href);
    u.searchParams.set("r", S.room);
    return u.toString();
  }
  function qrImg(text) {
    const qr = qrcode(0, "M"); qr.addData(text); qr.make();
    return h("img", { src: qr.createDataURL(8, 2), alt: "QR code" });
  }

  // cor de fundo, ritmo das luzes e música de cada momento
  function ambience() {
    const st = S && S.step >= 0 ? S.steps[S.step] : null, d = document.body.dataset, cur = S && S.cur;
    const set = (mood, luz, track, opt) => { d.mood = mood; d.luz = luz; MUSICA.play(track, opt); };
    if (!S) return set("vermelho", "calma", null);
    if (!st) return set("vermelho", "calma", "espera");
    if (st.kind === "howto") return set("verde", "calma", "regras");
    if (st.kind === "round") return set("vermelho", "festa", "ronda");
    if (st.kind === "unlock") { const skip = Date.now() - unlockAt >= UNLOCK_MS; return set("palco", "tensa", skip ? "festa" : null); }
    if (st.kind === "rank") return set("vermelho", "festa", "podio" + S.steps.slice(0, S.step).filter(x => x.kind === "rank").length % 2);
    if (st.kind === "final") return set("vermelho", "festa", "festa", { delay: 3.3 });
    if (st.kind === "mime") {
      const ph = S.mime ? S.mime.phase : "intro";
      return ph === "run" ? set("palco", "tensa", "corrida", { dur: S.mime.time }) : ph === "judge" ? set("palco", "tensa", null) : set("palco", "calma", ph === "done" ? "podio0" : "manha", ph === "done" ? { delay: 1.6 } : {});
    }
    if (cur && cur.closed) return cur.type === "vote" && cur.winners.length === 1 ? set("verde", "tensa", "tensao", { again: true, delay: 1 }) : set("verde", "calma", "resposta", { delay: 1.4 });
    if (cur && (cur.phase === "write" || cur.type === "vote")) return set("verde", "calma", "manha");
    set("verde", "tensa", "tensao", { again: true });
  }

  function render(soft) {
    if (soft && S && S.step >= 0) { // alguém entrou ou saiu a meio: não mexer no temporizador nem nas animações
      updateAnswered();
      return;
    }
    clearInterval(tick); tick = null;
    ambience();
    if (!S) return renderSetup();
    nextBtn.classList.remove("hidden"); hint.classList.remove("hidden");
    if (S.step < 0) return renderLobby();
    const st = S.steps[S.step];
    if (st.kind === "howto") return renderHowto(st);
    if (st.kind === "unlock") return renderUnlock();
    if (st.kind === "round") return renderRound(st);
    if (st.kind === "q") return S.cur && S.cur.closed ? renderReveal() : renderQuestion();
    if (st.kind === "rank") return renderRank(st);
    if (st.kind === "mime") return renderMime();
    if (st.kind === "final") return renderFinal();
  }

  // quiz já alojado no site, mas encriptado: só abre com a chave que vem no link (depois do #) e nunca sai deste computador
  const KEY_LS = "quizNatal.host.key";
  const b64 = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  function siteKey() {
    const m = /^#k=([\w-]{20,})$/.exec(location.hash);
    if (m) { localStorage.setItem(KEY_LS, m[1]); history.replaceState(null, "", location.pathname + location.search); }
    return localStorage.getItem(KEY_LS);
  }
  // link com chave aberto num separador que já tinha a página: recarrega para a usar
  addEventListener("hashchange", () => { if (location.hash.startsWith("#k=")) location.reload(); });
  async function siteQuiz(key) {
    const r = await fetch("quiz.enc", { cache: "no-cache" });
    if (!r.ok) throw new Error("quiz.enc " + r.status);
    const buf = new Uint8Array(await r.arrayBuffer());
    const k = await crypto.subtle.importKey("raw", b64(key), "AES-GCM", false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, k, buf.slice(12))));
  }

  function renderSetup(errs) {
    nextBtn.classList.add("hidden"); hint.classList.add("hidden");
    const saved = localStorage.getItem(LS_KEY);
    const file = h("input", { type: "file", multiple: "", accept: ".json,image/*", class: "hidden" });
    const errBox = h("div", { class: "err" }, errs ? errs.join("\n") : "");
    file.onchange = async () => {
      images = {};
      let quiz = null;
      for (const f of file.files) {
        if (f.name.toLowerCase().endsWith(".json")) {
          try { quiz = JSON.parse(await f.text()); } catch (e) { errBox.textContent = "JSON inválido: " + e.message; return; }
        } else images[f.name] = URL.createObjectURL(f);
      }
      if (S && S.step >= 0) { if (quiz) takeImages(quiz); render(); return; } // jogo retomado: só precisamos das fotos
      if (!quiz) {
        // só imagens: continuar um jogo guardado
        if (S) { render(); return; }
        errBox.textContent = "Escolhe o ficheiro .json do quiz (e as fotos ao mesmo tempo)."; return;
      }
      const e = validate(quiz);
      if (e.length) { errBox.textContent = e.join("\n"); return; }
      takeImages(quiz);
      const missing = missingImages(quiz);
      if (missing.length && !confirm("Faltam estas fotos:\n" + missing.join("\n") + "\n\nContinuar mesmo assim?")) return;
      newGame(quiz); startPeer(); render();
    };
    const key = siteKey();
    const start = key ? h("button", { class: "btn", onclick: async () => {
      start.disabled = true; errBox.textContent = "A abrir o quiz…";
      let quiz;
      try { quiz = await siteQuiz(key); } catch (e) {
        console.warn(e); start.disabled = false;
        errBox.textContent = e.name === "OperationError" ? "A chave do link não abre este quiz. Usa o link completo." : "Não consegui descarregar o quiz. Vê a ligação à internet e tenta outra vez.";
        return;
      }
      const e = validate(quiz);
      if (e.length) { start.disabled = false; errBox.textContent = e.join("\n"); return; }
      images = {}; takeImages(quiz);
      newGame(quiz); startPeer(); render();
    } }, saved ? "Começar jogo novo" : "Começar") : null;
    const resume = saved ? h("div", { class: "card", style: "margin-top:2vh" },
      h("div", { class: "sub" }, "Há um jogo a meio guardado neste computador."),
      h("button", { class: "btn", onclick: () => {
        S = JSON.parse(saved); S.players.forEach(p => p.connected = false); startPeer();
        images = JSON.parse(localStorage.getItem(IMG_KEY) || "{}");
        if (missingImages(S.quiz).length) { errBox.textContent = "Escolhe outra vez as fotos do quiz."; file.click(); } else render();
      } }, "Continuar jogo"),
      h("button", { class: "btn alt", onclick: () => { localStorage.removeItem(LS_KEY); localStorage.removeItem(IMG_KEY); renderSetup(); } }, "Apagar")) : null;
    app.replaceChildren(h("div", { class: "screen" },
      h("div", { class: "cover" }, ART.santa("fixe"), h("div", null,
      h("h1", null, "Quiz de Natal"),
      h("div", { class: "card" },
        h("div", { class: "sub" }, key ? "Está tudo pronto. Liga a TV e chama a família!" : "Escolhe o ficheiro quiz.json. As fotos já vêm lá dentro."),
        start,
        h("button", { class: key ? "btn alt" : "btn", onclick: () => file.click() }, key ? "Carregar outro ficheiro" : "Carregar quiz"),
        key ? null : h("button", { class: "btn alt", onclick: () => { newGame(window.DEMO_QUIZ); startPeer(); render(); } }, "Jogo de demonstração"),
        h("button", { class: "btn ghost", onclick: e => { const k = Object.keys(MUSICA.tracks); trk = (trk + 1) % (k.length + 1); MUSICA.play(k[trk] || null, { again: true, dur: 12 }); e.currentTarget.textContent = k[trk] ? MUSICA.tracks[k[trk]].label : "Testar som"; } }, "Testar som"),
        file, errBox),
      resume))));
    let trk = -1;
  }

  function renderLobby() {
    const online = peer && peer.open;
    app.replaceChildren(h("div", { class: "screen lob" }, ART.santa("fixe"),
      h("h1", null, S.quiz.title || "Quiz de Natal"),
      h("div", { class: "lobby" },
        h("div", null,
          online ? h("div", { class: "qr" }, qrImg(playUrl())) : h("div", { class: "sub" }, "A ligar ao servidor…"),
          h("div", { class: "code" }, online ? playUrl().replace(/^https?:\/\//, "") : "")),
        h("div", null,
          h("h2", null, "Aponta a câmara, tira uma selfie e escolhe a tua alcunha"),
          h("div", { class: "players" }, S.players.length ? S.players.map(p => h("div", { class: "lobbyp" + (p.connected ? "" : " off") }, av(p, "9vw", "hat"), h("div", null, p.name))) : h("div", { class: "sub" }, "À espera de jogadores…")),
          h("div", { class: "sub", style: "margin-top:3vh" }, "Quando estiverem todos, carrega em Seguinte.")))));
  }

  function renderHowto(st) {
    const s = window.HOWTO[st.n];
    app.replaceChildren(h("div", { class: "screen howto n" + s.panels.length },
      h("h1", null, s.title),
      h("div", { class: "panels" }, s.panels.map((p, i) => {
        const art = h("div", { class: "art" }); art.innerHTML = p.svg; // SVG fixo do próprio jogo
        return h("div", { class: "panel k" + i }, art, h("div", { class: "cap" }, h("b", null, p.head), h("div", null, p.text)));
      })),
      s.foot ? h("div", { class: "foot" }, s.foot) : null));
  }

  function renderUnlock() {
    const skip = Date.now() - unlockAt >= UNLOCK_MS;
    if (!skip) tick = setTimeout(() => MUSICA.play("festa"), UNLOCK_MS + 600 - (Date.now() - unlockAt));
    app.replaceChildren(h("div", { class: "screen unlock" + (skip ? " done" : "") },
      h("div", { class: "beams" }),
      h("div", { class: "news" }, h("div", { class: "alarm" }, ic("sino"), " Atenção! ", ic("sino")), h("div", null, "Interrompemos este quiz para uma notícia de última hora…")),
      h("div", { class: "gift" }, ic("presente")),
      h("div", { class: "flash" }),
      h("div", { class: "reveal" },
        h("div", { class: "sub" }, "Nova ajuda desbloqueada!"),
        h("h1", null, "Dobro ou lixo-me"),
        h("div", { class: "deal" },
          h("div", { class: "good" }, ic("dado", "ico"), h("b", null, "Acertas"), h("div", null, "Pontos a DOBRAR")),
          h("div", { class: "or" }, "ou"),
          h("div", { class: "badd" }, ic("lixo", "ico"), h("b", null, "Falhas"), h("div", null, "Lixaste-te: perdes pontos"))),
        h("div", { class: "sub" }, "Só podes usar uma vez. Faltam 5 perguntas. Ativa no telemóvel ANTES de responder!")),
      h("div", { class: "conf" }, Array.from({ length: 60 }, (_, i) => h("i", { style: `left:${Math.random() * 100}%;background:${["#f6b93b", "#ff8a7a", "#9be07a", "#fff3dc", "#bfe3e6"][i % 5]};animation-delay:${(skip ? 0 : 6) + Math.random() * 2}s` })))));
  }

  function renderRound(st) {
    const r = S.quiz.rounds[st.ri];
    const t0 = ((r.questions || [])[0] || {}).type || "mc", k = r.type === "mime" ? ["mascara", "susto"] : r.multiplier > 1 ? ["taca", "festa"] : { vote: ["micro", "fixe"], zoom: ["camera", "susto"], order: ["ampulheta", "fixe"], bluff: ["mentira", "chiu"] }[t0] || ["presente", st.ri % 2 ? "fixe" : "festa"];
    app.replaceChildren(h("div", { class: "screen round" }, ART.santa(k[1]), h("div", { class: "rtxt" },
      h("div", { class: "round-num" }, ic(k[0]), h("span", null, `Ronda ${st.ri + 1} de ${S.quiz.rounds.length}`)),
      h("h1", { class: r.name.length > 22 ? "long" : "" }, r.name),
      r.description ? h("div", { class: "round-desc" }, r.description) : null,
      r.multiplier > 1 ? h("h2", { style: "color:var(--gold)" }, `Pontos a ×${r.multiplier}!`) : null)));
  }

  // avatar: selfie ou, se não houver, a inicial
  function av(p, size, top) {
    const pic = p.photo ? h("img", { class: "av", src: p.photo, alt: "", style: `width:${size};height:${size}` })
      : h("div", { class: "av ini", style: `width:${size};height:${size};font-size:calc(${size} * .5)` }, p.name.slice(0, 1).toUpperCase());
    return top ? h("span", { class: "avw t-" + top, style: `--s:${size}` }, pic, top === "hat" ? ART.hat() : top === "rena" ? [ART.antlers(), h("i", { class: "nose" })] : null) : pic;
  }

  function imgSrc(name) { return (window.DEMO_IMAGES || {})[name] || images[name] || name; }

  function qHeader(q) {
    const st = S.steps[S.step], r = R();
    const nQ = r.questions.length;
    return h("div", { class: "qtop" },
      h("span", { class: "tag" }, `${r.name} · ${st.qi + 1}/${nQ}`),
      q.about ? h("span", { class: "tag gold" }, `Sobre: ${q.about}`) : h("span"),
      r.multiplier > 1 ? h("span", { class: "tag gold" }, `×${r.multiplier}`) : h("span", { class: "tag" }, `${S.players.length} jogadores`));
  }

  function optGrid(opts, cls) {
    return h("div", { class: "opts" }, opts.map((o, i) => h("div", { class: `opt c${i % 6} ${cls ? cls(i) : ""}` }, h("span", { class: "let" }, LET[i]), h("span", null, o))));
  }

  function renderQuestion() {
    const q = Q(), cur = S.cur, total = qTime(q);
    const C = 2 * Math.PI * 45;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.innerHTML = `<circle cx="50" cy="50" r="45" fill="#fff3dc" stroke="rgba(0,0,0,.35)" stroke-width="8"/><circle class="ring" cx="50" cy="50" r="45" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0"/>`;
    const num = h("div", { class: "num" }, total);
    const timer = h("div", { class: "timer" + (cur.type === "bluff" ? "" : " bonus") }, svg, num);
    const answered = h("div", { class: "answered", id: "answered" });
    let media = null, zimg = null;
    if (q.image) {
      zimg = h("img", { src: imgSrc(q.image), alt: "", style: cur.type === "zoom" ? "" : "object-fit:contain" });
      media = h("div", { class: "media" + (cur.type === "zoom" ? "" : " clear") }, zimg);
      zimg.onerror = () => { media.replaceChildren(h("div", { class: "nophoto" }, ic("camera"), " Falta a foto")); };
    }
    let body;
    if (cur.phase === "write") body = h("div", { class: "invent" }, ic("mentira", "ico"), h("div", null, "Inventa no telemóvel uma resposta FALSA que pareça verdadeira."), h("small", null, "1 ponto por cada pessoa que enganares. Depois, 1 ponto se descobrires a verdade."));
    else if (cur.type === "order") body = h("div", { class: "orderlist" }, cur.options.map((o, i) => h("div", { class: `opt c${i % 6}` }, h("span", { class: "let" }, "?"), h("span", null, o))));
    else body = optGrid(cur.options);
    app.replaceChildren(h("div", { class: "screen" },
      qHeader(q),
      h("div", { class: "qtext" }, q.q),
      media ? h("div", { class: "row" }, media, h("div", { class: "qwrap" }, timer, answered)) : h("div", { class: "row" }, timer, answered),
      body));
    if (zimg && cur.type === "zoom") {
      const zf = q.zoomFrom || 6;
      zimg.style.transformOrigin = `${q.zoomX ?? 50}% ${q.zoomY ?? 50}%`;
      zimg.style.transform = `scale(${zf})`;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        zimg.style.transition = `transform ${Math.max(5, total - 5)}s linear`;
        zimg.style.transform = "scale(1)";
      }));
    }
    updateAnswered();
    const ringEl = svg.querySelector(".ring");
    let lastSec = null;
    tick = setInterval(() => {
      const el = (Date.now() - cur.startedAt) / 1000;
      const left = Math.max(0, total - el);
      const sec = Math.ceil(left);
      num.textContent = sec;
      ringEl.setAttribute("stroke-dashoffset", String(C * (1 - left / total)));
      timer.classList.toggle("bonus", cur.type !== "bluff" && el <= bonusTime(q));
      timer.classList.toggle("hot", sec <= 5);
      MUSICA.stage(sec <= 5 ? 2 : el > bonusTime(q) ? 1 : 0);
      if (sec !== lastSec && sec <= 5 && sec > 0) MUSICA.fx("tique");
      lastSec = sec;
      if (left <= 0) { clearInterval(tick); closeQuestion(); }
    }, 100);
  }
  function updateAnswered() {
    const el = document.getElementById("answered"); if (!el || !S.cur) return;
    const write = S.cur.phase === "write", done = write ? S.cur.lies : S.cur.answers;
    const n = Object.keys(done).length;
    el.replaceChildren(h("div", null, `${n}/${S.players.length} ${write ? "já inventaram" : "responderam"}`),
      h("div", { class: "players", style: "margin-top:1vh;max-width:30vw" }, S.players.map(p => {
        const a = done[p.pid];
        return h("div", { class: "ansp" + (a ? " in" : "") }, av(p, "4.2vw"), h("small", null, a ? "✓ " : "", p.name, S.cur.fifty[p.pid] ? ic("tesoura") : null, S.cur.dbl[p.pid] ? ic("dado") : null, a && a.copy ? ic("macaco") : null));
      })));
  }

  function renderReveal() {
    const q = Q(), cur = S.cur;
    let body;
    if (cur.type === "order") {
      body = h("div", { class: "orderlist" }, q.items.map((it, i) => h("div", { class: `opt c${i % 6}` }, h("span", { class: "let" }, i + 1), h("span", null, it.text), it.detail ? h("span", { class: "det" }, it.detail) : null)));
    } else if (cur.type === "vote") {
      body = h("div", { class: "opts" }, cur.options.map((o, i) => h("div", { class: `opt c${i % 6} ${cur.winners.includes(i) ? "win" : "dim"}` }, h("span", { class: "let" }, LET[i]), h("span", null, o), h("span", { class: "cnt" }, `${cur.counts[i]} voto${cur.counts[i] === 1 ? "" : "s"}`))));
      if (cur.winners.length === 1) body = h("div", null, body, defence(cur.options[cur.winners[0]]));
    } else if (cur.type === "bluff") {
      // primeiro caem as mentiras, uma a uma, e só no fim aparece a verdade
      let k = 0;
      const lies = cur.by.filter(b => b !== "truth").length;
      body = h("div", { class: "opts" }, cur.options.map((o, i) => {
        const truth = cur.by[i] === "truth", victims = S.players.filter(p => cur.eff[p.pid] && cur.eff[p.pid].v === i), author = P(cur.by[i]);
        const at = (truth ? lies : k++) * 1.6 + .6;
        return h("div", { class: `opt c${i % 6} bl ${truth ? "truth" : "lie"}`, style: `--at:${at}s` }, h("div", { class: "bltxt" }, h("div", null, o),
          h("small", null, ic(truth ? "certo" : "mentira"), truth ? " A verdade" : author ? ` Mentira de ${author.name}` : " Mentira do apresentador", victims.length ? ` · ${truth ? "descoberta por" : "enganou"} ${victims.map(v => v.name).join(", ")}` : truth ? " · ninguém descobriu!" : " · não enganou ninguém")));
      }));
    } else {
      const counts = cur.options.map(() => 0);
      Object.values(cur.eff).forEach(a => { if (a && counts[a.v] != null) counts[a.v]++; });
      body = h("div", { class: "opts" }, cur.options.map((o, i) => h("div", { class: `opt c${i % 6} ${i === q.answer ? "win" : "dim"}` }, h("span", { class: "let" }, LET[i]), h("span", null, o), h("span", { class: "cnt" }, counts[i] ? [ic("pessoa"), " " + counts[i]] : ""))));
    }
    const who = h("div", { class: "who" }, S.players.map(p => {
      const r = cur.results[p.pid] || { answered: false };
      const pts = r.pts > 0 ? `+${fmt(r.pts)}` : r.pts < 0 ? fmt(r.pts) : r.answered ? "" : "sem resposta";
      return h("div", { class: "chip " + (r.ok ? "ok" : "ko") }, av(p, "2.6vw"), ` ${r.ok ? "✓" : "✗"} ${p.name} `, h("small", null, pts, r.dbl ? ic("dado") : "", r.fooled ? [" ", ic("mentira"), ` enganou ${r.fooled}`] : "", r.copy ? [" ", ic("macaco"), ` copiou ${r.copy}`] : (r.ms != null ? ` · ${(r.ms / 1000).toFixed(1).replace(".", ",")}s` : "")));
    }));
    app.replaceChildren(h("div", { class: "screen" },
      qHeader(q),
      h("div", { class: "qtext", style: "font-size:2.8vw" }, q.q),
      q.image ? h("div", { class: "media clear", style: "height:30vh;width:60vw" }, h("img", { src: imgSrc(q.imageReveal || q.image), alt: "", style: "object-fit:contain" })) : null,
      body,
      q.note ? h("div", { class: "note" }, q.note) : null,
      who));
    if (cur.type === "bluff") app.firstChild.style.setProperty("--end", (cur.by.length * 1.6 + .4) + "s");
    app.firstChild.classList.toggle("bluffrev", cur.type === "bluff");
  }
  // o mais votado tem 10 segundos para se defender em voz alta
  function defence(name) {
    const num = h("b", null, "10"), box = h("div", { class: "defence" }, ic("micro"), ` ${name}, tens `, num, " segundos para te defenderes!");
    const t0 = Date.now();
    tick = setInterval(() => {
      const l = Math.max(0, 10 - Math.floor((Date.now() - t0) / 1000));
      num.textContent = l;
      MUSICA.stage(l <= 4 ? 2 : 1);
      if (!l) { clearInterval(tick); MUSICA.fx("fim"); MUSICA.play("resposta", { delay: 1 }); document.body.dataset.luz = "calma"; box.replaceChildren(ic("relogio"), " Acabou o tempo. Culpado!"); }
    }, 200);
    return box;
  }

  // ---------- ranking ----------
  const SHAME = ["Este ano só recebe carvão", "Hoje lava a loiça", "Até o cão fazia melhor", "Alguém que lhe explique as regras", "Prémio: um par de meias", "Come as rabanadas de ontem", "Nem o Pai Natal o salva", "Está só a aquecer… há uma hora"];
  let shamedPid = null;
  function podiumEl(final) {
    const o = S.players.slice().sort((a, b) => b.score - a.score);
    const gains = !final && S.last ? S.last.gains : {}, before = !final && S.last ? S.last.ranks : {};
    const extra = p => {
      const g = gains[p.pid] || 0, d = (before[p.pid] || rankOf(p)) - rankOf(p);
      return h("div", { class: "gain" }, g ? h("span", { class: g > 0 ? "up" : "down" }, (g > 0 ? "+" : "") + fmt(g)) : null, d ? h("span", { class: d > 0 ? "up" : "down" }, d > 0 ? ` ▲${d}` : ` ▼${-d}`) : null);
    };
    // o último só é humilhado se estiver mesmo sozinho em último
    const last = o.length > 1 ? o[o.length - 1] : null;
    const shamed = last && o.length > 2 && last.score < o[o.length - 2].score ? last : null;
    if (shamed && shamed.pid !== shamedPid && !final) MUSICA.fx("vergonha", .7); // só quando muda o último, para não cansar
    shamedPid = shamed && shamed.pid;
    const stand = o.filter(p => p !== shamed);
    const top = stand.slice(0, 3), rest = stand.slice(3);
    const hgt = final ? ["25vh", "16vh", "11vh"] : ["29vh", "19vh", "11.5vh"], size = ["13vw", "9.5vw", "7.5vw"];
    return h("div", { class: "rankwrap" },
      h("div", { class: "podium" }, [1, 0, 2].filter(i => top[i]).map(i => h("div", { class: `pod p${i + 1}` },
        i === 0 ? h("div", { class: "crown" }, ic("coroa")) : null, av(top[i], size[i], i === 0 ? null : "hat"), h("div", { class: "nm" }, top[i].name), extra(top[i]),
        h("div", { class: "blk", style: `height:${hgt[i]}` }, h("div", null, rankOf(top[i]) + "º"), h("small", null, fmt(top[i].score) + " pts"))))),
      rest.length || shamed ? h("div", { class: "losers" },
        rest.map(p => h("div", { class: "mid" }, av(p, "6vw"), h("div", null, `${rankOf(p)}º ${p.name}`), h("small", null, fmt(p.score) + " pts"), extra(p))),
        shamed ? h("div", { class: "shame" }, h("div", { class: "coal" }, ic("carvao")), av(shamed, "7vw", "rena"), h("div", null, `${rankOf(shamed)}º ${shamed.name}`), h("small", null, fmt(shamed.score) + " pts"), extra(shamed),
          h("div", { class: "sign" }, final ? "Vai lavar a loiça toda!" : SHAME[S.step % SHAME.length])) : null) : null);
  }

  function renderRank(st) {
    const nx = S.steps[S.step + 1];
    app.replaceChildren(h("div", { class: "screen rank" },
      h("div", { class: "round-num" }, st.end ? `Fim da ronda ${st.ri + 1}` : S.quiz.rounds[st.ri].name),
      h("h2", { class: "ranktitle" }, "Classificação"),
      podiumEl(false),
      st.end && nx && nx.kind === "round" ? h("div", { class: "sub" }, `A seguir: ${S.quiz.rounds[nx.ri].name}`) : null));
  }

  function renderMime() {
    const m = S.mime, a = P(m.mimer), b = P(m.guesser), key = m.key;
    const who = h("div", { class: "duo" },
      h("div", null, av(a, "15vw", "hat"), h("h2", null, a.name), h("div", { class: "sub" }, "faz a mímica, calado")),
      h("div", { class: "vs" }, ic("mascara")),
      h("div", null, av(b, "15vw", "hat"), h("h2", null, b.name), h("div", { class: "sub" }, "adivinha")));
    let foot;
    if (m.phase === "intro") foot = [h("div", { class: "round-desc" }, `${a.name}, a palavra está no teu telemóvel. Sem falar e sem mostrar!`), h("div", { class: "sub" }, `${m.time} segundos · ${m.pts} pontos para cada um. Seguinte = começar`)];
    else if (m.phase === "run") {
      const num = h("div", { class: "bignum" }, m.time);
      foot = [num, judge()];
      let last = null;
      tick = setInterval(() => {
        const left = Math.max(0, m.time - (Date.now() - m.startedAt) / 1000), sec = Math.ceil(left);
        num.textContent = sec;
        if (sec !== last && sec <= 5 && sec > 0) MUSICA.fx("tique");
        last = sec;
        if (left <= 0) { clearInterval(tick); MUSICA.fx("fim"); if (S.mime && S.mime.key === key && S.mime.phase === "run") mimePhase("judge"); }
      }, 100);
    } else if (m.phase === "judge") foot = [h("h2", null, "Tempo! Adivinhou?"), judge()];
    else foot = [h("h1", null, m.ok ? `+${m.pts} para cada um!` : "Nada feito!"), h("h2", null, `A palavra era: ${m.word}`)];
    function judge() {
      return h("div", null, h("button", { class: "btn", onclick: e => { e.currentTarget.blur(); finishMime(true); } }, ic("certo"), " Adivinhou"), h("button", { class: "btn alt", onclick: e => { e.currentTarget.blur(); finishMime(false); } }, ic("errado"), " Falhou"));
    }
    app.replaceChildren(h("div", { class: "screen" }, h("div", { class: "round-num" }, "Mímica"), who, ...foot));
  }

  function renderFinal() {
    const best = Math.max(...S.players.map(p => p.score)), win = S.players.filter(p => p.score === best);
    nextBtn.classList.add("hidden");
    app.replaceChildren(h("div", { class: "screen rank fin" },
      h("div", { class: "beams" }), h("h1", { class: "ranktitle" }, ic("taca"), " " + win.map(p => p.name).join(" & ") + " ", ic("taca")),
      podiumEl(true),
      h("button", { class: "btn alt newgame", onclick: () => { if (confirm("Apagar este jogo e voltar ao início?")) { localStorage.removeItem(LS_KEY); localStorage.removeItem(IMG_KEY); location.reload(); } } }, "Novo jogo")));
  }

  // a TV não pode adormecer a meio do jogo
  async function keepAwake() { try { await navigator.wakeLock.request("screen"); } catch (e) {} }
  document.addEventListener("click", keepAwake, { once: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") keepAwake(); });

  // arranque
  render();
})();
