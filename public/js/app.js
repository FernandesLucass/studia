// Decide qual tela mostrar e controla o tema.
import { el, estado, carregar, info, salvar } from './util.js';
import { inicio } from './inicio.js';
import { arvore } from './arvore.js';
import { player, soltarVideo } from './player.js';
import { divisor } from './divisor.js';
import { icone } from './icones.js';
import { atualizarLateral } from './lateral.js';
import { titulo } from './meta.js';
import { personalizar } from './personalizar.js';
import { tela, ir } from './telas.js';
import { favoritos } from './favoritos.js';
import { anotacoes } from './anotacoes.js';
import { progresso } from './progresso.js';
import { vazio } from './vazio.js';

const app = document.getElementById('app'), html = document.documentElement;

html.dataset.tema = localStorage.tema || 'escuro';
document.getElementById('tema').onclick = () => {
  const trocar = () => html.dataset.tema = localStorage.tema = html.dataset.tema === 'claro' ? 'escuro' : 'claro';
  document.startViewTransition ? document.startViewTransition(trocar) : trocar();
};

// botões do topo na tela do curso
function ferramentas(curso) {
  const botao = (nome, dica, ativo, aoClicar) => el('button', {
    className: 'ferramenta' + (ativo ? ' ativo' : ''), title: dica,
    onclick: e => aoClicar(e.currentTarget.classList.toggle('ativo'))
  }, icone(nome));

  document.getElementById('ferramentas').append(
    botao('favorito', 'Favoritar curso', !!info(curso).fav, sim => { info(curso).fav = sim; salvar(curso); }),
    botao('editar', 'Editar curso', false, () => location.hash = encodeURIComponent('editar:' + curso)),
    botao('painel', 'Mostrar/esconder lista', !!localStorage.semLateral, esconder => {
      html.classList.toggle('sem-lateral', esconder);
      localStorage.semLateral = esconder ? '1' : '';
    }));
}

function sala(curso) {
  const lista = estado.cursos.get(curso), palco = el('section', { className: 'palco' });
  const primeira = lista.includes(estado.abrir) ? estado.abrir : lista.find(k => !info(k).visto) || lista[0] || '';
  const menu = arvore(curso, lista, primeira, k => player(palco, k, menu.marcar));
  ferramentas(curso);
  app.replaceChildren(el('div', { className: 'sala' }, palco, divisor(), menu.nav));
  if (primeira) player(palco, primeira, menu.marcar);
  else palco.replaceChildren(vazio({ simbolo: 'pasta', titulo: 'Nenhuma aula por aqui',
    texto: 'Não encontrei vídeos, PDFs ou imagens na pasta deste curso.' }));
}

function rota() {
  soltarVideo();
  const id = decodeURIComponent(location.hash.slice(1));
  const nome = id.startsWith('tela:') ? id.slice(5) : '';
  const editado = id.startsWith('editar:') ? id.slice(7) : '';
  const naSala = estado.cursos.has(id);

  document.getElementById('ferramentas').replaceChildren();
  document.getElementById('titulo').textContent = naSala ? titulo(id) : '';
  html.classList.toggle('na-sala', naSala);
  html.classList.toggle('sem-lateral', !!localStorage.semLateral);

  if (estado.cursos.has(editado)) personalizar(app, editado, false, () => ir(editado, null), true);
  else if (naSala) { sala(id); estado.abrir = null; }
  else if (nome === 'favoritos') favoritos(app);
  else if (nome === 'anotacoes') anotacoes(app);
  else if (nome === 'progresso') progresso(app);
  else if (nome) tela(nome, app);
  else inicio(app);
  atualizarLateral(naSala ? null : nome);
}

onhashchange = rota;
carregar().then(rota).catch(e => { console.error(e); app.textContent = 'Não consegui ler a biblioteca. Veja o terminal.'; });
