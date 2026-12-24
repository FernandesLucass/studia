// Tela padrão para quando não há nada para mostrar.
import { el } from '../base/util.js';
import { icone } from './icones.js';

// folha de papel com quatro linhas escritas
function criarFolha() {
  return el('span', { className: 'folha' },
    el('i'),
    el('i'),
    el('i'),
    el('i'));
}

function criarDesenho(simbolo) {
  const selo = el('span', { className: 'selo' }, icone(simbolo));
  const desenho = el('div', { className: 'folhas' },
    criarFolha(),
    criarFolha(),
    criarFolha(),
    selo);

  desenho.setAttribute('aria-hidden', 'true');
  return desenho;
}

// simbolo: ícone do selo · botao e acao são opcionais
// menor: versão compacta, para caber abaixo de outros conteúdos
export function vazio({ simbolo, titulo, texto, botao, acao, menor }) {
  const classe = menor ? 'vazio menor' : 'vazio';

  return el('div', { className: classe },
    criarDesenho(simbolo),
    el('h2', { textContent: titulo }),
    el('p', { textContent: texto }),
    botao ? el('button', { textContent: botao, onclick: acao }) : '');
}

// aviso para quando o servidor não responde
export function semResposta(tentarDeNovo) {
  return vazio({
    simbolo: 'atualizar',
    titulo: 'Não consegui carregar',
    texto: 'O servidor do Studia não respondeu. Veja se ele está ligado no terminal.',
    botao: 'Tentar de novo',
    acao: tentarDeNovo,
  });
}
