/* Ecrãs de explicação do jogo: duas "bandas desenhadas" em SVG. */
window.HOWTO = (() => {
  "use strict";
  // boneco: x,y = centro da cabeça
  const face = { feliz: "M-14 10 Q0 28 14 10", triste: "M-13 20 Q0 6 13 20", o: "M-6 14 a6 7 0 1 0 12 0 a6 7 0 1 0 -12 0", serio: "M-11 15 L11 15" };
  const guy = (x, y, o = {}) => `<g transform="translate(${x} ${y}) rotate(${o.rot || 0}) scale(${o.s || 1})">
    <path d="${o.arms || "M-22 62 L-46 92 M22 62 L46 92"}" stroke="#f2c49b" stroke-width="11" stroke-linecap="round" fill="none"/>
    <path d="${o.legs || "M-12 110 L-16 146 M12 110 L16 146"}" stroke="#2b2b3a" stroke-width="12" stroke-linecap="round" fill="none"/>
    <rect x="-27" y="42" width="54" height="72" rx="20" fill="${o.c || "#c8102e"}"/>
    <circle r="34" fill="#f8d3ad"/>
    <circle cx="-12" cy="-4" r="4.5" fill="#222"/><circle cx="12" cy="-4" r="4.5" fill="#222"/>
    <path d="${face[o.m || "feliz"]}" fill="${o.m === "o" ? "#7a2a2a" : "none"}" stroke="#222" stroke-width="4" stroke-linecap="round"/>
    ${o.hat === false ? "" : `<path d="M-35 -14 Q-20 -62 34 -58 Q22 -40 35 -14 Z" fill="#c8102e"/><rect x="-40" y="-22" width="80" height="15" rx="7.5" fill="#fff"/><circle cx="37" cy="-56" r="10" fill="#fff"/>`}
  </g>`;
  const t = (x, y, s, txt, extra = "") => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" font-weight="800" ${extra}>${txt}</text>`;
  const bubble = (x, y, w, txt, tail = 1) => `<g><rect x="${x}" y="${y}" width="${w}" height="50" rx="22" fill="#fff3dc" stroke="#2b1215" stroke-width="4"/><path d="M${x + w / 2 - 12} ${y + 48} l${tail * 6} 26 l18 -26" fill="#fff3dc" stroke="#2b1215" stroke-width="4"/><rect x="${x + 8}" y="${y + 38}" width="${w - 16}" height="9" fill="#fff"/>${t(x + w / 2, y + 34, 25, txt, 'fill="#222"')}</g>`;
  const svg = body => `<svg viewBox="0 0 520 270" preserveAspectRatio="xMidYMid meet">${body}</svg>`;

  const scenes = {
    tv: svg(`<rect x="28" y="24" width="250" height="156" rx="14" fill="#1a1a26"/><rect x="40" y="36" width="226" height="132" rx="6" fill="#bfe3e6"/>
      <path d="M95 74 l40 16 M211 74 l-40 16" stroke="#2b1215" stroke-width="9" stroke-linecap="round"/><circle cx="120" cy="100" r="10" fill="#2b1215"/><circle cx="186" cy="100" r="10" fill="#2b1215"/><path d="M116 142 Q153 118 190 142" stroke="#2b1215" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M110 180 l-18 40 M196 180 l18 40" stroke="#1a1a26" stroke-width="12" stroke-linecap="round"/>
      ${guy(410, 104, { m: "serio", c: "#17694f", arms: "M-22 62 L-52 40 M22 62 L48 34 L30 0" })}
      <rect x="340" y="116" width="30" height="50" rx="6" fill="#2b1215" transform="rotate(-12 355 140)"/><rect x="344" y="122" width="22" height="36" rx="2" fill="#f6b93b" transform="rotate(-12 355 140)"/>
      ${bubble(276, 2, 240, "Sim, senhora TV!", 1)}`),
    fast: svg(`<path d="M20 90 h90 M10 125 h70 M30 160 h70" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>
      ${guy(170, 92, { rot: 14, c: "#c98612", arms: "M-22 62 L-54 44 M22 62 L56 74", legs: "M-12 108 L-48 128 M12 108 L44 132" })}
      ${ART.raw("fogo",60,180,52)}${t(200, 256, 40, "+1,5", 'fill="#f6b93b"')}
      ${guy(410, 84, { m: "serio", c: "#6c7a89", arms: "M-22 62 L-34 100 M22 62 L40 40 L22 22" })}${t(462,58,40,"Zzz",'fill="#fff3dc"')}${ART.raw("caracol",292,164,64)}${t(430, 256, 40, "+1", 'fill="#fff"')}`),
    rank: svg(`<rect x="60" y="160" width="150" height="110" fill="#f6b93b"/>${t(135, 236, 62, "1º", 'fill="#2b1215"')}
      ${guy(135, 46, { hat: false, s: .8, arms: "M-22 62 L-56 18 M22 62 L56 18" })}${ART.raw("coroa",108,-22,54)}${ART.raw("sino",22,34,40)}${ART.raw("sino",206,34,40)}
      ${guy(330, 120, { m: "triste", c: "#8a7a66", hat: false, arms: "M-22 62 L-10 86 M22 62 L58 78" })}${ART.raw("carvao",306,42,50)}
      ${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${440 + (i % 2) * 8 - 4}" cy="${250 - i * 20}" rx="58" ry="13" fill="#fff" stroke="#9aa" stroke-width="4"/>`).join("")}${ART.raw("meia",414,72,56)}`),
    mime: svg(`<ellipse cx="140" cy="250" rx="110" ry="14" fill="#000" opacity=".25"/>
      ${guy(140, 96, { m: "o", rot: -10, c: "#222", arms: "M-22 62 L-64 30 L-50 -12 M22 62 L70 60 L84 20", legs: "M-12 108 L-52 122 L-50 152 M12 108 L30 146" })}
      
      ${guy(400, 106, { m: "o", c: "#3f7f8a", arms: "M-22 62 L-50 88 M22 62 L48 40 L26 10" })}${bubble(262, 6, 236, "Uma galinha?!", 1)}`),
    fifty: svg(`<rect x="30" y="40" width="210" height="60" rx="14" fill="#17694f"/><rect x="30" y="160" width="210" height="60" rx="14" fill="#3f7f8a"/>${t(135, 82, 34, "Certa?", 'fill="#fff"')}${t(135, 202, 34, "Certa?", 'fill="#fff"')}
      <g opacity=".55"><rect x="290" y="36" width="96" height="56" rx="12" fill="#c8102e" transform="rotate(-12 338 64)"/><rect x="398" y="50" width="92" height="56" rx="12" fill="#c8102e" transform="rotate(16 444 78)"/><rect x="290" y="170" width="96" height="56" rx="12" fill="#c98612" transform="rotate(10 338 198)"/><rect x="398" y="176" width="92" height="56" rx="12" fill="#c98612" transform="rotate(-18 444 204)"/></g>
      ${ART.raw("tesoura",336,78,112)}`),
    copy: svg(`${guy(150, 90, { m: "serio", c: "#c8102e", arms: "M-22 62 L-40 96 M22 62 L58 84" })}<rect x="196" y="132" width="36" height="58" rx="7" fill="#2b1215"/><rect x="201" y="139" width="26" height="42" rx="2" fill="#bfe3e6"/>
      ${ART.raw("macaco",296,90,146)}<path d="M306 134 L240 156" stroke="#f6b93b" stroke-width="7" stroke-dasharray="14 12"/>${bubble(330, 4, 176, "Igual a ele!", 1)}`),
    secret: svg(`${ART.raw("presente",160,34,200)}<path d="M120 60 L400 226 M400 60 L120 226" stroke="#c7ccd1" stroke-width="17" stroke-dasharray="26 9" stroke-linecap="round"/>
      ${ART.raw("cadeado",212,108,96)}${t(72, 150, 120, "?", 'fill="#f6b93b" transform="rotate(-14 72 150)"')}${t(452, 150, 120, "?", 'fill="#f6b93b" transform="rotate(14 452 150)"')}`)
  };
  return [
    { title: "Como é que isto funciona?", panels: [
      ["tv", "A TV manda, tu obedeces", "A pergunta aparece na TV. No telemóvel só respondes. Tens 30 segundos (1 minuto nas de ordenar)."],
      ["fast", "Quem pensa muito, perde", "Certo vale 1 ponto. Certo nos primeiros 15 segundos vale 1,5."],
      ["rank", "Glória ou loiça", "Depois de cada pergunta há pódio. O último é humilhado em público."],
      ["mime", "Mímica a pares", "O 1.º salva o último, o 2.º salva o 3.º. Acertaram? 2 pontos para cada um."]
    ] },
    { title: "As tuas ajudas (só uma vez cada!)", panels: [
      ["fifty", "50/50", "Corta as respostas erradas e deixa só duas. A partir daí, é contigo."],
      ["copy", "Copiar", "Ficas com a resposta de outra pessoa. Se ela errar, erras também!"],
      ["secret", "Ajuda secreta", "Aparece quase no fim. Pode salvar-te… ou enterrar-te de vez."]
    ], foot: "Proibido: Google, IA, espreitar o telemóvel do lado e subornar o apresentador (a não ser com rabanadas)" }
  ].map(s => ({ ...s, panels: s.panels.map(([k, a, b]) => ({ svg: scenes[k], head: a, text: b })) }));
})();
