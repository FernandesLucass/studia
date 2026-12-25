// Ícones do app: cada nome tem o desenho (SVG) correspondente.
import { el, tipo } from '../base/util.js';

const DESENHOS = {
  // menu e telas
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  painel: '<path class="cheio" d="M15 4h6v16h-6z"/><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  casa: '<path d="M4 11l8-7 8 7v9H4z"/>',
  busca: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
  anotacao: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  grafico: '<path d="M5 20v-8M12 20V5M19 20v-11M3 20h18"/>',
  config: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.500"/><circle cx="15" cy="17" r="2.500"/>',

  // arquivos
  pasta: '<path d="M3 6h6l2 2h10v11H3z"/>',
  aberta: '<path d="M3 18V6h6l2 2h8v3M3 19l3-8h16l-3 8z"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  imagem: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5 19l6-6 3 3 3-3 4 4"/>',
  pdf: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7"/>',
  arquivo: '<path d="M6 3h8l5 5v13H6zM14 3v5h5"/>',
  compactado: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M10 6h1M10 9h1M10 12h1M9 15h3v3H9z"/>',

  // marcações
  favorito: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  coracao: '<path d="M12 20S3 14.500 3 8.500C3 5.500 5 4 7.500 4c2 0 3.500 1 4.500 3 1-2 2.500-3 4.500-3C19 4 21 5.500 21 8.500c0 6-9 11.500-9 11.500z"/>',
  certo: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',

  // ações
  editar: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  lixeira: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  vassoura: '<path d="M14 10l6-7M9 9l6 6M9 9l-6 8c2 3 5 4 8 4l4-6M7 16l3 3"/>',
  ordem: '<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>',
  baixar: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
  atualizar: '<path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5"/>',

  // estudo
  fogo: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-6 2 1 2 3 2 3s3-3 2-8z"/>',
  trofeu: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 15v5M8 20h8"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',

  // níveis da tela de progresso
  broto: '<path d="M12 21v-9M12 12c0-4-3-6-8-6 0 4 3 6 8 6zM12 15c0-4 3-6 8-6 0 4-3 6-8 6z"/>',
  bussola: '<circle cx="12" cy="12" r="9"/><path d="M16 8l-2.500 5.500L8 16l2.500-5.500z"/>',
  montanha: '<path d="M2 20l8-11 4 5.500 2-2.500 6 8zM10 9V3l5 2-5 2"/>',
  coroa: '<path d="M5 16L3 7l5 4 4-6 4 6 5-4-2 9zM5 20h14"/>',

  // configurações
  banco: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
};

export function icone(nome) {
  return el('span', {
    className: 'icone ' + nome,
    innerHTML: `<svg viewBox="0 0 24 24">${DESENHOS[nome]}</svg>`,
  });
}

export function iconeDaAula(chave) {
  const tag = tipo(chave)[1];
  if (tag === 'iframe') {
    return icone('pdf');
  }
  if (tag === 'img') {
    return icone('imagem');
  }
  return icone('video');
}

// ícone de um arquivo que o Studia não abre
export function iconeDoOutro(arquivo) {
  const ehCompactado = /\.(zip|rar|7z|tar|gz|bz2|xz|zst)$/i.test(arquivo);
  return icone(ehCompactado ? 'compactado' : 'arquivo');
}

// o "pulinho" ao marcar algo
export function pular(alvo) {
  const quadros = [
    { transform: 'scale(.4)' },
    { transform: 'scale(1.35)' },
    { transform: 'scale(1)' },
  ];
  return alvo.animate(quadros, { duration: 350, easing: 'ease' });
}
