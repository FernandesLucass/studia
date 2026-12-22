// Decide qual tela mostrar e controla o tema.
import { el, estado, carregar, enviar, info } from './util.js';
import { inicio } from './inicio.js';
import { arvore } from './arvore.js';
import { player } from './player.js';
import { divisor } from './divisor.js';
import { nomeDe } from './util.js';
import { icone } from './icones.js';
import { tela } from './telas.js';
import { atualizarLateral } from './lateral.js';
import { salvar } from './util.js';

const app = document.getElementById('app'), html = document.documentElement;

html.dataset.tema = localStorage.tema || 'escuro';
document.getElementById('tema').onclick = () => {
  const trocar = () => html.dataset.tema = localStorage.tema = html.dataset.tema === 'claro' ? 'escuro' : 'claro';
  document.startViewTransition ? document.startViewTransition(trocar) : trocar();
};

function sala(curso) {
  const lista = estado.cursos.get(curso), palco = el('section', { className: 'palco' });
  const primeira = lista.includes(estado.abrir) ? estado.abrir : lista.find(k => !info(k).visto) || lista[0] || '';
  const menu = arvore(curso, lista, primeira, k => player(palco, k, menu.marcar));
  menu.nav.append(el('p', {}, el('button', { textContent: 'Remover curso da biblioteca', onclick: async () => {
    await enviar('/api/cursos', { pasta: curso, remover: true }); await carregar(); location.hash = '';
  } })));
    const botao = (nome, titulo, ativo, aoClicar) => {
    const b = el('button', { className: 'ferramenta' + (ativo ? ' ativo' : ''), title: titulo,
      onclick: () => aoClicar(b.classList.toggle('ativo')) }, icone(nome));
    return b;
  };
  document.getElementById('ferramentas').append(
    botao('favorito', 'Favoritar curso', !!info(curso).fav, sim => { info(curso).fav = sim; salvar(curso); }),
    botao('editar', 'Editar curso (em breve)', false, () => {}),
    botao('painel', 'Mostrar/esconder lista', !!localStorage.semLateral, esconder => {
      html.classList.toggle('sem-lateral', esconder);
      localStorage.semLateral = esconder ? '1' : '';
    }));(
    botao('favorito', 'Favoritar (em breve)'),
    botao('editar', 'Editar curso (em breve)'),
    botao('painel', 'Mostrar/esconder lista', () => localStorage.semLateral = html.classList.toggle('sem-lateral') ? '1' : ''));
    app.replaceChildren(el('div', { className: 'sala' }, palco, divisor(), menu.nav));
  if (primeira) player(palco, primeira, menu.marcar); else palco.textContent = 'Essa pasta não tem aulas.';
}
function rota() {
  const id = decodeURIComponent(location.hash.slice(1));
  document.getElementById('ferramentas').replaceChildren();
  html.classList.toggle('na-sala', estado.cursos.has(id));
  html.classList.toggle('sem-lateral', !!localStorage.semLateral);
    document.getElementById('titulo').textContent = estado.cursos.has(id) ? nomeDe(id) : '';
  const nome = id.startsWith('tela:') ? id.slice(5) : '';
  if (estado.cursos.has(id)) { sala(id); estado.abrir = null; }
  else if (nome) tela(nome, app);
  else inicio(app);
  atualizarLateral(estado.cursos.has(id) ? null : nome);
}
onhashchange = rota;
carregar().then(rota).catch(e => { console.error(e); app.textContent = 'Não consegui ler a biblioteca. Veja o terminal.'; });
