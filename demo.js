// Quiz de demonstração: serve para testar todos os tipos de pergunta.
// O quiz verdadeiro é carregado a partir de um ficheiro .json no ecrã inicial.
window.DEMO_QUIZ = {
  title: "Quiz de Natal (demo)",
  time: 30,        // segundos por pergunta
  bonusTime: 15,   // responder dentro deste tempo dá bónus
  points: 1,       // pontos por resposta certa
  bonus: 0.5,      // bónus por rapidez
  rounds: [
    {
      name: "Quem conhece quem?",
      description: "Perguntas sobre a família. Quem conhece melhor quem?",
      questions: [
        { type: "mc", about: "Pai", q: "Em que país fica a Lapónia?", options: ["Noruega", "Finlândia", "Islândia", "Canadá"], answer: 1 },
        { type: "mc", q: "Duas verdades e uma mentira: qual é a MENTIRA?", options: ["O Pai Natal tem 9 renas", "O bacalhau é norueguês", "O peru vem do Peru"], answer: 2, note: "O peru é originário da América do Norte." }
      ]
    },
    {
      name: "Zoom out",
      description: "A foto começa muito ampliada e vai abrindo. Onde é?",
      questions: [
        { type: "zoom", q: "Onde é isto?", image: "demo:tree", zoomFrom: 7, zoomX: 50, zoomY: 20, options: ["Árvore de Natal", "Pinheiro bravo", "Brócolo", "Cacto"], answer: 0 }
      ]
    },
    {
      name: "Põe por ordem",
      description: "Toca nos itens pela ordem certa no telemóvel.",
      questions: [
        { type: "order", q: "Do mais antigo para o mais recente", items: [
          { text: "Primeira árvore de Natal registada", detail: "1510" },
          { text: "Primeiro postal de Natal", detail: "1843" },
          { text: "'White Christmas' de Bing Crosby", detail: "1942" },
          { text: "'All I Want for Christmas Is You'", detail: "1994" } ] }
      ]
    },
    {
      name: "Quem é mais provável…?",
      description: "Vota numa pessoa. Ganha quem votar com a maioria!",
      questions: [
        { type: "vote", q: "Quem é mais provável de adormecer no sofá depois do almoço?" }
      ]
    },
    {
      name: "Final a dobrar",
      description: "Tudo vale o dobro. Ainda dá para virar o jogo!",
      multiplier: 2,
      questions: [
        { type: "mc", q: "Quantos dias tem o Advento (no máximo)?", options: ["24", "25", "28", "31"], answer: 2 }
      ]
    }
  ]
};

// Imagem de demonstração desenhada em SVG (sem ficheiros externos)
window.DEMO_IMAGES = {
  "demo:tree": "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 600'>
      <rect width='800' height='600' fill='#123'/>
      <polygon points='400,60 250,300 550,300' fill='#1b7a3d'/>
      <polygon points='400,150 200,420 600,420' fill='#17863f'/>
      <polygon points='400,260 160,540 640,540' fill='#14903f'/>
      <rect x='370' y='540' width='60' height='50' fill='#6b3e1f'/>
      <polygon points='400,20 412,52 446,52 418,72 428,104 400,84 372,104 382,72 354,52 388,52' fill='#f5c542'/>
      <circle cx='330' cy='330' r='14' fill='#d7263d'/><circle cx='470' cy='380' r='14' fill='#2e86de'/>
      <circle cx='300' cy='480' r='14' fill='#f5c542'/><circle cx='520' cy='490' r='14' fill='#d7263d'/>
      <circle cx='410' cy='220' r='12' fill='#fff'/>
    </svg>`)
};
