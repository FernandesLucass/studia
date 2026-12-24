# Studia

Player local de cursos.

Requisitos: Node.js e FFmpeg.

Rodar no navegador: `node server.js` e abrir http://localhost:3000

Rodar em uma janela própria: `npm install`, `npx install-electron` e `npm run app`

## Gerar o instalador

Ubuntu: `npm run instalador:linux`. O arquivo `.deb` sai na pasta `instaladores/`.

Windows: `npm run instalador:windows`. Antes, é preciso colocar o FFmpeg na pasta
`ferramentas/ffmpeg-windows/`:

1. Baixe o `ffmpeg-n8.1-latest-win64-lgpl-shared-8.1.zip`, em
   [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds/releases/tag/latest).
2. Copie para essa pasta o `LICENSE.txt` e tudo o que está em `bin/`, menos o `ffplay.exe`.

No Linux, esse comando precisa do Wine para criar o desinstalador.

## Onde ficam os dados

O banco, as capas e os vídeos convertidos ficam fora da pasta do código:

- Linux: `~/.local/share/studia`
- Windows: `%APPDATA%\Studia`
- Mac: `~/Library/Application Support/Studia`

Se a pasta do código já tiver um `studia.db`, o Studia continua usando esse.

## Inspiração

O visual e várias funções do Studia foram inspirados no
[ckourse](https://github.com/redaantar/ckourse), de Reda Antar.
O código do Studia foi escrito do zero, e os dois projetos não têm ligação oficial.

## Licença

[MIT](LICENSE)

O player de vídeo é o [Video.js](https://videojs.org), com licença Apache 2.0.

O instalador do Windows leva o [FFmpeg](https://ffmpeg.org), com licença LGPL. O programa e o
código-fonte usado estão em [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds).
