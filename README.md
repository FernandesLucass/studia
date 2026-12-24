# Studia

Player local de cursos.

Requisitos: Node.js e FFmpeg.

Rodar no navegador: `node server.js` e abrir http://localhost:3000

Rodar em uma janela própria: `npm install`, `npx install-electron` e `npm run app`

## Gerar o instalador

Ubuntu: `npm run instalador:linux`. O arquivo `.deb` sai na pasta `instaladores/`.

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
