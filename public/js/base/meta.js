// Dados do curso (título, professor, tópico, capa) e durações.
import { el, estado, nomeDe } from './util.js';

const COR_PADRAO = 200;

export function metaDe(curso) {
  return estado.progresso[curso]?.meta || {};
}

export function titulo(curso) {
  return metaDe(curso).titulo || nomeDe(curso);
}

export function capa(curso, meta = metaDe(curso)) {
  const nome = el('strong', { textContent: meta.titulo || nomeDe(curso) });
  const professor = el('span', { textContent: meta.professor || '' });
  const bloco = el('div', { className: 'capa' }, nome, professor);
  bloco.style.setProperty('--h', meta.cor ?? COR_PADRAO);

  if (meta.capa) {
    // meta.capa muda quando a imagem é trocada, e assim o navegador busca a nova
    const endereco = `/api/capa?p=${encodeURIComponent(curso)}&v=${meta.capa}`;
    bloco.classList.add('foto');
    bloco.style.backgroundImage = `linear-gradient(#0003,#000b),url("${endereco}")`;
  }
  return bloco;
}

// pedidos já feitos, para não calcular as durações do mesmo curso de novo
const duracoesGuardadas = new Map();

// promessa com a duração de cada arquivo, em segundos; se falhar, vem um objeto vazio
export function duracoes(curso) {
  if (!duracoesGuardadas.has(curso)) {
    const pedido = fetch('/api/duracoes?p=' + encodeURIComponent(curso))
      .then(resposta => resposta.json())
      .catch(() => ({}));
    duracoesGuardadas.set(curso, pedido);
  }
  return duracoesGuardadas.get(curso);
}

// para usar quando os arquivos do curso mudam
export function esquecerDuracoes(curso) {
  duracoesGuardadas.delete(curso);
}

// segundos em texto: "45min" ou "2h 5min"
export function horas(segundos) {
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) {
    return `${minutos}min`;
  }
  return `${Math.floor(minutos / 60)}h ${minutos % 60}min`;
}
