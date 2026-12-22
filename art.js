/* Quiz de Natal: todos os desenhos do jogo (ícones, Pai Natal, luzes, malha e neve), em SVG. */
window.ART = (() => {
  "use strict";
  const C = { red: "#c8102e", deep: "#8f0d22", green: "#17694f", dark: "#0a3a2c", cream: "#fff3dc", gold: "#f6b93b", amber: "#c98612", ink: "#2b1215", ice: "#bfe3e6", skin: "#f3b98f", shade: "#dd9468", brown: "#7b4a2b" };

  // ---------- ícones (quadro de 64) ----------
  const I = {
    arvore: `<path d="M28 50h8v10h-8z" fill="${C.brown}"/><path d="M32 6 50 30H41L55 50H9L23 30H14z" fill="#2c8f6a"/><path d="M32 6 50 30H41L55 50H32z" fill="${C.green}"/><circle cx="26" cy="28" r="3" fill="${C.gold}"/><circle cx="38" cy="36" r="3" fill="#ff8a7a"/><circle cx="24" cy="43" r="3" fill="${C.ice}"/><path d="m32 1 2.6 5.4 6 .8-4.400 4.100 1.100 5.900L32 14.400l-5.300 2.800 1.100-5.900-4.400-4.100 6-.8z" fill="${C.gold}"/>`,
    presente: `<rect x="9" y="28" width="46" height="31" rx="3" fill="${C.red}"/><path d="M32 28h23v28a3 3 0 0 1-3 3H32z" fill="${C.deep}"/><rect x="5" y="19" width="54" height="12" rx="3" fill="#e2304b"/><rect x="27" y="19" width="10" height="40" fill="${C.gold}"/><path d="M32 19C22 20 12 17 14 9c2-7 15-3 18 10C35 6 48 2 50 9c2 8-8 11-18 10z" fill="none" stroke="${C.gold}" stroke-width="5" stroke-linejoin="round"/>`,
    coroa: `<path d="M7 20 20 33 32 11 44 33 57 20 52 50H12z" fill="${C.gold}"/><path d="M32 11 44 33 57 20 52 50H32z" fill="#e39f22"/><rect x="11" y="47" width="42" height="9" rx="4" fill="${C.amber}"/><circle cx="7" cy="18" r="5" fill="#ff8a7a"/><circle cx="32" cy="9" r="5" fill="#ff8a7a"/><circle cx="57" cy="18" r="5" fill="#ff8a7a"/><circle cx="32" cy="41" r="4" fill="${C.red}"/>`,
    taca: `<path d="M17 10H6c0 14 5 20 14 21M47 10h11c0 14-5 20-14 21" fill="none" stroke="${C.amber}" stroke-width="5"/><path d="M15 5h34v16c0 12-7 20-17 20S15 33 15 21z" fill="${C.gold}"/><path d="M32 5h17v16c0 12-7 20-17 20z" fill="#e39f22"/><path d="M28 40h8v10h-8z" fill="${C.amber}"/><rect x="18" y="49" width="28" height="10" rx="3" fill="${C.deep}"/>`,
    carvao: `<path d="M8 46 14 26 28 14 46 18 57 34 52 52 30 58z" fill="#2c2a30"/><path d="M14 26 28 14 33 30 20 38z" fill="#4b4852"/><path d="M33 30 46 18 57 34 42 40z" fill="#3b3841"/><path d="M20 38 33 30 42 40 30 58 8 46z" fill="#24222a"/><path d="m20 23 7-6 2 5z" fill="#77737f"/>`,
    tesoura: `<path d="M20 40 48 6l5 8-25 32z" fill="#dfe7e8"/><path d="M44 40 16 6l-5 8 25 32z" fill="#b9c6c8"/><circle cx="32" cy="30" r="3" fill="${C.ink}"/><circle cx="18" cy="49" r="9" fill="none" stroke="${C.red}" stroke-width="6"/><circle cx="46" cy="49" r="9" fill="none" stroke="${C.red}" stroke-width="6"/>`,
    macaco: `<circle cx="9" cy="32" r="8" fill="${C.brown}"/><circle cx="55" cy="32" r="8" fill="${C.brown}"/><circle cx="9" cy="32" r="4" fill="${C.skin}"/><circle cx="55" cy="32" r="4" fill="${C.skin}"/><circle cx="32" cy="32" r="24" fill="${C.brown}"/><path d="M32 22c-5-8-17-4-16 6 0 5 3 7 3 7-4 14 5 19 13 19s17-5 13-19c0 0 3-2 3-7 1-10-11-14-16-6z" fill="${C.skin}"/><circle cx="24" cy="29" r="3.500" fill="${C.ink}"/><circle cx="40" cy="29" r="3.500" fill="${C.ink}"/><path d="M22 42q10 9 20 0" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M29 37h1M34 37h1" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`,
    dado: `<path d="M32 4 58 17v29L32 60 6 46V17z" fill="${C.red}"/><path d="M32 4 58 17 32 31 6 17z" fill="#f2566c"/><path d="M58 17v29L32 60V31z" fill="${C.deep}"/><g fill="${C.cream}"><ellipse cx="32" cy="17" rx="5" ry="3"/><ellipse cx="13" cy="28" rx="3" ry="4"/><ellipse cx="25" cy="48" rx="3" ry="4"/><ellipse cx="19" cy="38" rx="3" ry="4"/><ellipse cx="39" cy="36" rx="3" ry="4"/><ellipse cx="51" cy="31" rx="3" ry="4"/><ellipse cx="39" cy="49" rx="3" ry="4"/><ellipse cx="51" cy="43" rx="3" ry="4"/></g>`,
    mentira: `<circle cx="26" cy="35" r="22" fill="${C.skin}"/><path d="M4 28C8 10 22 4 40 14L48 27C34 20 16 20 4 28z" fill="${C.green}"/><path d="M40 14c2-6 6-9 10-9-2 4-2 9-6 13z" fill="${C.red}"/><path d="M27 34 62 29v8L27 42z" fill="${C.shade}"/><circle cx="20" cy="32" r="3" fill="${C.ink}"/><circle cx="34" cy="29" r="3" fill="${C.ink}"/><path d="M17 47q8 6 16-1" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`,
    sino: `<path d="M32 6c14 0 17 11 18 24 1 9 7 12 7 17H7c0-5 6-8 7-17C15 17 18 6 32 6z" fill="${C.gold}"/><path d="M32 6c14 0 17 11 18 24 1 9 7 12 7 17H32z" fill="#e39f22"/><circle cx="32" cy="52" r="7" fill="${C.amber}"/><rect x="28" y="2" width="8" height="8" rx="4" fill="${C.amber}"/>`,
    ampulheta: `<path d="M16 10h32c0 14-10 16-12 22 2 6 12 8 12 22H16c0-14 10-16 12-22-2-6-12-8-12-22z" fill="${C.ice}"/><path d="M21 19h22c-3 7-9 8-11 13-2-5-8-6-11-13zM19 54c1-7 8-9 13-10 5 1 12 3 13 10z" fill="${C.gold}"/><rect x="11" y="4" width="42" height="8" rx="4" fill="${C.red}"/><rect x="11" y="52" width="42" height="8" rx="4" fill="${C.red}"/>`,
    camera: `<path d="M22 14l4-7h12l4 7z" fill="${C.deep}"/><rect x="4" y="14" width="56" height="42" rx="8" fill="${C.red}"/><path d="M4 26h56v10H4z" fill="${C.cream}"/><circle cx="32" cy="35" r="15" fill="${C.ink}"/><circle cx="32" cy="35" r="10" fill="#3f7f8a"/><circle cx="28" cy="31" r="3.500" fill="#fff"/><circle cx="51" cy="21" r="3" fill="${C.gold}"/>`,
    tv: `<path d="M22 5l10 11L42 5" fill="none" stroke="${C.cream}" stroke-width="4" stroke-linecap="round"/><rect x="4" y="14" width="56" height="40" rx="8" fill="${C.brown}"/><rect x="10" y="20" width="36" height="28" rx="5" fill="${C.ice}"/><path d="M17 44 28 25l11 19z" fill="${C.green}"/><circle cx="53" cy="26" r="3" fill="${C.gold}"/><circle cx="53" cy="36" r="3" fill="${C.gold}"/><path d="M14 54h8v6h-8zM42 54h8v6h-8z" fill="${C.ink}"/>`,
    micro: `<rect x="19" y="3" width="26" height="36" rx="13" fill="#dfe7e8"/><path d="M32 3a13 13 0 0 1 13 13v10a13 13 0 0 1-13 13z" fill="#b9c6c8"/><path d="M20 13h24M19 21h26M20 29h24" stroke="#6f8588" stroke-width="3"/><path d="M11 24c0 15 9 22 21 22s21-7 21-22M32 46v10" fill="none" stroke="${C.gold}" stroke-width="5" stroke-linecap="round"/><rect x="17" y="54" width="30" height="7" rx="3.500" fill="${C.amber}"/>`,
    relogio: `<circle cx="16" cy="13" r="9" fill="${C.gold}"/><circle cx="48" cy="13" r="9" fill="${C.gold}"/><path d="M15 53 9 61M49 53l6 8" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="35" r="24" fill="${C.red}"/><circle cx="32" cy="35" r="17" fill="${C.cream}"/><path d="M32 24v11l8 5" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
    certo: `<circle cx="32" cy="32" r="28" fill="${C.green}"/><path d="m18 33 10 10 19-21" fill="none" stroke="${C.cream}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
    errado: `<circle cx="32" cy="32" r="28" fill="${C.red}"/><path d="m21 21 22 22M43 21 21 43" stroke="${C.cream}" stroke-width="8" stroke-linecap="round"/>`,
    meia: `<path d="M20 12h24v24c0 6 14 6 14 15 0 8-8 10-18 9-14-1-20-8-20-20z" fill="${C.green}"/><path d="M44 36c0 6 14 6 14 15 0 8-8 10-18 9 6-6 4-14 4-24z" fill="${C.dark}"/><rect x="15" y="5" width="34" height="13" rx="6" fill="${C.cream}"/><path d="m22 26 4 4 4-4 4 4 4-4 4 4" fill="none" stroke="${C.gold}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    mascara: `<path d="M3 12c10 4 21 4 31 0 2 20-3 34-15 36C7 46 1 32 3 12z" fill="${C.gold}"/><path d="M10 24q4-4 8 0M23 23q4-4 8 0" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M9 32q9 12 20-1z" fill="${C.ink}"/><path d="M34 22c9 4 18 4 27 1 1 18-5 32-16 33-10-1-15-14-11-34z" fill="${C.ice}"/><path d="M39 34h7M51 35h6" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M41 48q6-8 13 0" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`,
    lixo: `<path d="M12 20h40l-4 40H16z" fill="#8fa3a6"/><path d="M32 20h20l-4 40H32z" fill="#6f8588"/><path d="M23 28l1 24M32 28v24M41 28l-1 24" stroke="#dfe7e8" stroke-width="3" stroke-linecap="round"/><path d="M8 17 54 9" stroke="#b9c6c8" stroke-width="7" stroke-linecap="round"/><path d="m26 11 9-2" stroke="#6f8588" stroke-width="5" stroke-linecap="round"/>`,
    cadeado: `<path d="M19 30V20a13 13 0 0 1 26 0v10" fill="none" stroke="#dfe7e8" stroke-width="7"/><rect x="10" y="28" width="44" height="32" rx="7" fill="${C.gold}"/><path d="M32 28h15a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7H32z" fill="#e39f22"/><circle cx="32" cy="41" r="5" fill="${C.ink}"/><path d="M30 42h4l2 10h-8z" fill="${C.ink}"/>`,
    fogo: `<path d="M34 3c4 13 19 19 17 38-1 13-10 20-19 20S13 54 13 41c0-10 7-13 9-22 5 3 6 7 6 11 6-7 8-16 6-27z" fill="#f2683c"/><path d="M33 29c2 8 9 10 9 19 0 7-5 11-10 11s-10-4-10-11c0-6 4-8 5-13 3 2 4 4 4 6 2-4 3-8 2-12z" fill="${C.gold}"/>`,
    caracol: `<path d="M3 54c10 2 40 2 50 0 6-1 8-9 6-22h-7c1 9-2 13-9 13z" fill="${C.skin}"/><path d="M53 32 49 21M58 32l4-11" stroke="${C.skin}" stroke-width="3.500" stroke-linecap="round"/><circle cx="26" cy="32" r="19" fill="${C.amber}"/><path d="M26 32c3-3 6 2 2 5-5 4-11-1-9-7 2-8 13-8 16 0 2 7-2 13-8 14" fill="none" stroke="${C.cream}" stroke-width="3.500" stroke-linecap="round"/>`,
    aluno: `<circle cx="32" cy="32" r="28" fill="${C.gold}"/><path d="M32 15v18M32 45v1" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>`,
    pessoa: `<circle cx="32" cy="20" r="14" fill="${C.ink}"/><path d="M6 60c0-17 11-24 26-24s26 7 26 24z" fill="${C.ink}"/>`,
    voltar: `<path d="M26 12 10 28l16 16M12 28h26c10 0 16 6 16 13s-5 12-12 12h-8" fill="none" stroke="${C.cream}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
    som: `<path d="M6 24h12L34 9v46L18 40H6z" fill="${C.cream}"/><path d="M42 22q8 10 0 20M50 14q15 18 0 36" fill="none" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>`,
    sombaixo: `<path d="M6 24h12L34 9v46L18 40H6z" fill="${C.cream}"/><path d="M42 22q8 10 0 20" fill="none" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>`,
    semsom: `<path d="M6 24h12L34 9v46L18 40H6z" fill="${C.cream}"/><path d="m43 24 16 16M59 24 43 40" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>`,
    pai: `<circle cx="32" cy="32" r="32" fill="${C.gold}"/><circle cx="32" cy="36" r="18" fill="${C.skin}"/><path d="M12 36c0 16 9 25 20 25s20-9 20-25c-5 5-9 5-12 3h-16c-3 2-7 2-12-3z" fill="${C.cream}"/><path d="M12 25C16 8 36 0 54 12c3 4 4 8 4 13-4-5-8-6-11-5l2 6z" fill="${C.red}"/><rect x="9" y="22" width="44" height="9" rx="4.500" fill="${C.cream}"/><circle cx="58" cy="27" r="5" fill="${C.cream}"/><path d="M17 32h13l-2 7h-9zM34 32h13l-2 7h-9z" fill="${C.ink}"/>`
  };
  const raw = (k, x, y, s) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 64 64">${I[k] || ""}</svg>`;
  function el(html, cls) { const s = document.createElement("span"); s.className = cls; s.setAttribute("aria-hidden", "true"); s.innerHTML = html; return s; }
  const ic = (k, cls = "") => el(`<svg viewBox="0 0 64 64">${I[k] || ""}</svg>`, "ic " + cls);

  // ---------- o Pai Natal parolo ----------
  const MIT = "#45b086";
  const mitt = (x, y, r = 0, f = "") => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-22" y="16" width="44" height="18" rx="9" fill="${C.cream}"/><path d="M-20 18c-4-22 2-40 20-40s24 18 20 40z" fill="${MIT}"/><path d="M0-22c18 0 24 18 20 40H4z" fill="${C.green}" opacity=".6"/>${f}</g>`;
  const sleeve = d => `<path d="${d}" fill="none" stroke="${C.deep}" stroke-width="56" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C.red}" stroke-width="46" stroke-linecap="round"/>`;
  const thumb = `<path d="M-16 4c-16-6-18-24-10-26 8-1 10 10 18 14z" fill="${MIT}"/>`;
  const arms = {
    fixe: sleeve("M92 400 C40 390 30 340 48 300") + mitt(50, 262, -8, `<path d="M-6-14c-6-22 0-34 8-33 8 0 9 14 7 32z" fill="${MIT}"/>`) + sleeve("M310 402 C352 420 350 440 300 452") + mitt(272, 448, -80),
    chiu: sleeve("M94 402 C50 420 60 450 110 452") + mitt(134, 448, 80) + sleeve("M312 400 C370 380 340 320 270 300") + mitt(236, 286, -62, `<path d="M-6-14c-4-26 0-42 7-42s9 16 7 42z" fill="${MIT}"/>`),
    festa: sleeve("M92 392 C40 360 30 300 34 250") + mitt(34, 206, -12, thumb) + sleeve("M312 392 C366 360 374 300 368 250") + mitt(368, 206, 12, `<g transform="scale(-1 1)">${thumb}</g>`),
    susto: sleeve("M92 398 C50 380 52 320 82 290") + mitt(92, 256, 14) + sleeve("M312 398 C354 380 352 320 322 290") + mitt(312, 256, -14)
  };
  function santa(pose = "fixe") {
    const shock = pose === "susto";
    const eyes = shock ? `<ellipse cx="168" cy="196" rx="19" ry="22" fill="#fff"/><ellipse cx="236" cy="196" rx="19" ry="22" fill="#fff"/><circle cx="168" cy="198" r="7" fill="${C.ink}"/><circle cx="236" cy="198" r="7" fill="${C.ink}"/>` : "";
    const gy = shock ? -44 : 0;
    const glasses = `<g transform="translate(0 ${gy})"><path d="M124 178h156" stroke="${C.gold}" stroke-width="7"/><path d="M130 176h64l-5 27c-2 11-9 16-22 16h-12c-13 0-18-5-20-16zM208 176h64l-5 27c-2 11-9 16-22 16h-12c-13 0-18-5-20-16z" fill="${C.ink}" stroke="${C.gold}" stroke-width="5" stroke-linejoin="round"/><path d="m142 184 17 0-15 24zM220 184l17 0-15 24z" fill="#fff" opacity=".32"/></g>`;
    return `<svg viewBox="0 0 404 470" class="santa">
      <path d="M58 470C46 372 112 316 202 316s156 56 144 154z" fill="${C.red}"/><path d="M202 316c90 0 156 56 144 154H240z" fill="${C.deep}"/>
      <path d="M182 320h40l6 150h-52z" fill="${C.cream}"/>
      <ellipse cx="202" cy="200" rx="86" ry="78" fill="${C.skin}"/><path d="M202 122c48 0 86 35 86 78s-38 78-86 78c44-30 44-126 0-156z" fill="${C.shade}" opacity=".6"/>
      <ellipse cx="136" cy="228" rx="17" ry="11" fill="#ee7f6b"/><ellipse cx="268" cy="228" rx="17" ry="11" fill="#e06a58"/>
      <path d="M114 196c-26 26-26 62-6 80 0 26 18 42 38 42 8 22 34 32 56 26 22 6 48-4 56-26 20 0 38-16 38-42 20-18 20-54-6-80-6 30-20 42-40 42H154c-20 0-34-12-40-42z" fill="${C.cream}"/>
      <path d="M290 196c26 26 26 62 6 80 0 26-18 42-38 42-8 22-34 32-56 26 34-10 70-50 72-110 10-8 14-20 16-38z" fill="#ecd3ae"/>
      ${shock ? `<ellipse cx="202" cy="272" rx="17" ry="21" fill="#6e1420"/>` : `<path d="M176 264q26 26 52 0z" fill="#6e1420"/><path d="M182 266h40l-3 5h-34z" fill="#fff"/>`}
      <path d="M202 240c-16-16-54-16-72 6 14-2 18 6 32 8 18 3 32-4 40-14 8 10 22 17 40 14 14-2 18-10 32-8-18-22-56-22-72-6z" fill="#fff"/>
      ${eyes}${glasses}
      <ellipse cx="202" cy="228" rx="19" ry="15" fill="#ee7f6b"/><ellipse cx="196" cy="223" rx="6" ry="4" fill="#fff" opacity=".6"/>
      <path d="M112 148C112 62 178 6 258 34c52 18 86 62 92 120-22-34-46-44-62-38l6 32z" fill="${C.red}"/><path d="M258 34c52 18 86 62 92 120-22-34-46-44-62-38l6 32h-40c22-40 26-84 4-114z" fill="${C.deep}"/>
      <rect x="94" y="132" width="216" height="42" rx="21" fill="${C.cream}"/><path d="M202 174h87a21 21 0 0 0 0-42h-20c16 14 6 36-67 42z" fill="#ecd3ae"/><circle cx="352" cy="164" r="25" fill="${C.cream}"/><path d="M352 189a25 25 0 0 0 18-42c2 24-6 34-18 42z" fill="#ecd3ae"/>
      <path d="M128 330 Q202 470 276 330" fill="none" stroke="${C.gold}" stroke-width="10" stroke-dasharray="3 12" stroke-linecap="round"/><path d="m202 384 9 19 21 3-15 15 3 21-18-10-18 10 3-21-15-15 21-3z" fill="${C.gold}"/><path d="m202 384 9 19 21 3-15 15 3 21-18-10z" fill="#e39f22"/>
      ${arms[pose] || arms.fixe}</svg>`;
  }

  // barrete por cima das selfies; hastes e nariz vermelho para quem vai em último
  const hat = `<svg viewBox="0 0 120 70"><path d="M14 52C14 14 48-2 78 10c20 8 30 24 32 42-8-12-16-14-22-12l2 12z" fill="${C.red}"/><path d="M78 10c20 8 30 24 32 42-8-12-16-14-22-12l2 12H76c8-14 10-30 2-42z" fill="${C.deep}"/><rect x="6" y="44" width="92" height="19" rx="9.500" fill="${C.cream}"/><circle cx="109" cy="55" r="10" fill="${C.cream}"/></svg>`;
  const antlers = `<svg viewBox="0 0 120 60"><path d="M40 58C36 40 26 36 14 32M30 40C24 32 24 22 26 12M36 48C42 40 44 30 42 22M80 58c4-18 14-22 26-26M90 40c6-8 6-18 4-28M84 48c-6-8-8-18-6-26" fill="none" stroke="#a5683a" stroke-width="8" stroke-linecap="round"/></svg>`;

  // ---------- luzes de Natal ----------
  const BULBS = ["#ffd166", "#ff8a7a", "#9be07a", "#bfe3e6"];
  function lights(n = 20) {
    const w = 100, H = 70, W = n * w;
    let d = "M0 6", b = "";
    for (let i = 0; i < n; i++) {
      d += ` Q${i * w + w / 2} 50 ${(i + 1) * w} 6`;
      for (const [k, dx, dy, r] of [[0, 25, 24, 14], [1, 75, 24, -14]]) b += `<g transform="translate(${i * w + dx} ${dy - 1}) rotate(${r})" class="bulb b${(i * 2 + k) % 4}"><circle cy="22" r="22" fill="${BULBS[(i * 2 + k) % 4]}" opacity=".22"/><rect x="-5" y="-2" width="10" height="10" rx="2" fill="#143d30"/><path d="M-9 14C-9 6 9 6 9 14 9 24 4 32 0 34-4 32-9 24-9 14z" fill="${BULBS[(i * 2 + k) % 4]}"/><path d="M-4 13c0-3 3-4 4-4" stroke="#fff" stroke-width="2.500" stroke-linecap="round" fill="none"/></g>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMin slice"><path d="${d}" fill="none" stroke="#143d30" stroke-width="4"/>${b}</svg>`;
  }

  // ---------- malha da camisola ----------
  const st = (x, y, c) => `<path d="M${x} ${y}l5 4v6l-5-4zM${x + 10} ${y}l-5 4v6l5-4z" fill="${c}"/>`;
  const url = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;
  const BAND = [
    "g.g.g.g.g.g.g.g.g.g.g.g.g.g.",
    "............................",
    "....c.............c.........",
    "...ccc.....c.c...ccc...c.c..",
    "..ccccc....ccc..ccccc..ccc..",
    "...ccc......c....ccc....c...",
    "..ccccc..cccc...ccccc.cccc..",
    ".ccccccc.cccc..cccccccc.cc..",
    "....g....c..c.....g..c..c...",
    "............................",
    "g.g.g.g.g.g.g.g.g.g.g.g.g.g."];
  const band = url(280, 104, `<rect width='280' height='104' fill='#7d0a1c'/>` + BAND.flatMap((r, y) => [...r].map((c, x) => st(x * 10, y * 9, c === "c" ? C.cream : c === "g" ? C.gold : "#a90f28"))).join(""));
  const knit = url(20, 18, [0, 1].flatMap(y => [0, 1].map(x => st(x * 10, y * 9 - 1, "#000"))).join(""));

  function dress(snowN) { // luzes, malha e neve, iguais na TV e no telemóvel
    document.documentElement.style.setProperty("--knit", knit);
    document.documentElement.style.setProperty("--band", band);
    const s = document.getElementById("snow");
    for (let i = 0; i < snowN; i++) { const f = document.createElement("i"), z = 3 + Math.random() * 7; f.className = "flake"; f.style.cssText = `left:${Math.random() * 100}vw;width:${z}px;height:${z}px;animation-duration:${9 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s`; s.append(f); }
    const g = document.createElement("div"); g.className = "lights"; g.setAttribute("aria-hidden", "true"); g.innerHTML = lights(); document.body.append(g);
  }
  return { C, ic, raw, santa: p => el(santa(p), "santabox"), hat: () => el(hat, "hat"), antlers: () => el(antlers, "hat antlers"), dress, names: Object.keys(I) };
})();
