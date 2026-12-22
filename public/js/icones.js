import { el } from './util.js';
const DESENHOS = {
  pasta: '<path d="M3 6h6l2 2h10v11H3z"/>',
  aberta: '<path d="M3 18V6h6l2 2h8v3M3 19l3-8h16l-3 8z"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  imagem: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5 19l6-6 3 3 3-3 4 4"/>',
  pdf: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7"/>',
  favorito: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  editar: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  painel: '<path class="cheio" d="M15 4h6v16h-6z"/><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  coracao: '<path d="M12 20S3 14.500 3 8.500C3 5.500 5 4 7.500 4c2 0 3.500 1 4.500 3 1-2 2.500-3 4.500-3C19 4 21 5.500 21 8.500c0 6-9 11.500-9 11.500z"/>'
};
export const icone = nome => el('span', { className: 'icone ' + nome,
  innerHTML: `<svg viewBox="0 0 24 24">${DESENHOS[nome]}</svg>` });

// o "pulinho" ao marcar algo
export const pular = alvo => alvo.animate(
  [{ transform: 'scale(.4)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
  { duration: 350, easing: 'ease' });

DESENHOS.lixeira = '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>';