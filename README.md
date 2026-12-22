# Quiz de Natal

Quiz para jogar em família: a TV mostra tudo, cada pessoa responde no telemóvel (lê o QR code, sem instalar nada).

- `index.html`: ecrã da TV (abre no portátil ligado à TV)
- `play.html`: ecrã do telemóvel (abre pelo QR code)
- As perguntas e as fotos **não estão neste repositório**: carregam-se no ecrã da TV a partir de um `quiz.json` local, que traz as fotos lá dentro (`images`).

Teclas na TV: Espaço / → = seguinte · M = som · F = ecrã inteiro.

`quiz.enc` é um quiz encriptado (AES-GCM). Só abre com a chave que vai no link do anfitrião (`#k=…`).

## Visual e som

- `art.js`: todos os desenhos, em SVG.
- `music.js`: música e efeitos tocados pelo browser. Melodias tradicionais ou em domínio público.
- `fonts/`: Shrikhand e Figtree (licença OFL, ver `LICENCAS.txt`).
