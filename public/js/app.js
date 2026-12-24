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
import { config } from './config.js';
import { alternarTema } from './tema.js';
import { progresso } from './progresso.js';
import { vazio } from './vazio.js';

const app = document.getElementById('app');
const html = document.documentElement;

document.getElementById('tema').onclick = alternarTema;

// ---------- botões do topo na tela do curso ----------

// aoClicar recebe true quando o botão fica ativo e false quando deixa de ficar
function criarFerramenta(nome, dica, ativo, aoClicar) {
  function alternar(evento) {
    const ficouAtivo = evento.currentTarget.classList.toggle('ativo');
    aoClicar(ficouAtivo);
  }

  const propriedades = {
    className: ativo ? 'ferramenta ativo' : 'ferramenta',
    title: dica,
    onclick: alternar,
  };
  return el('button', propriedades, icone(nome));
}

function mostrarFerramentas(curso) {
  function favoritar(favorito) {
    info(curso).fav = favorito;
    salvar(curso);
  }

  function editar() {
    location.hash = encodeURIComponent('editar:' + curso);
  }

  function esconderLista(esconder) {
    html.classList.toggle('sem-lateral', esconder);
    localStorage.semLateral = esconder ? '1' : '';
  }

  const ehFavorito = Boolean(info(curso).fav);
  const listaEscondida = Boolean(localStorage.semLateral);

  document.getElementById('ferramentas').append(
    criarFerramenta('favorito', 'Favoritar curso', ehFavorito, favoritar),
    criarFerramenta('editar', 'Editar curso', false, editar),
    criarFerramenta('painel', 'Mostrar/esconder lista', listaEscondida, esconderLista));
}

// ---------- tela do curso ----------

// a aula pedida por outra tela ou, sem pedido, a primeira ainda não vista
function escolherAula(lista) {
  if (lista.includes(estado.abrir)) {
    return estado.abrir;
  }
  return lista.find(chave => !info(chave).visto) || lista[0] || '';
}

function sala(curso) {
  const lista = estado.cursos.get(curso);
  const palco = el('section', { className: 'palco' });
  const primeira = escolherAula(lista);

  function abrirAula(chave) {
    player(palco, chave, menu.marcar);
  }

  const menu = arvore(curso, lista, primeira, abrirAula);
  mostrarFerramentas(curso);

  app.replaceChildren(
    el('div', { className: 'sala' },
      palco,
      divisor(),
      menu.nav));

  if (primeira) {
    abrirAula(primeira);
    return;
  }

  palco.replaceChildren(vazio({
    simbolo: 'pasta',
    titulo: 'Nenhuma aula por aqui',
    texto: 'Não encontrei vídeos, PDFs ou imagens na pasta deste curso.',
  }));
}

// ---------- escolha da tela ----------

// se o texto começa com o prefixo, devolve o que vem depois dele; senão, texto vazio
function depoisDe(prefixo, texto) {
  return texto.startsWith(prefixo) ? texto.slice(prefixo.length) : '';
}

function abrirTela(nome) {
  switch (nome) {
    case '':
      inicio(app);
      break;
    case 'favoritos':
      favoritos(app);
      break;
    case 'anotacoes':
      anotacoes(app);
      break;
    case 'progresso':
      progresso(app);
      break;
    case 'config':
      config(app);
      break;
    default:
      tela(nome, app);
  }
}

// o endereço (depois do #) pode ser: um curso, "tela:nome", "editar:curso" ou vazio (início)
function rota() {
  soltarVideo();

  const endereco = decodeURIComponent(location.hash.slice(1));
  const nomeDaTela = depoisDe('tela:', endereco);
  const cursoEditado = depoisDe('editar:', endereco);
  const naSala = estado.cursos.has(endereco);

  document.getElementById('ferramentas').replaceChildren();
  document.getElementById('titulo').textContent = naSala ? titulo(endereco) : '';
  html.classList.toggle('na-sala', naSala);
  html.classList.toggle('sem-lateral', Boolean(localStorage.semLateral));

  if (estado.cursos.has(cursoEditado)) {
    personalizar(app, cursoEditado, false, () => ir(cursoEditado, null), true);
  } else if (naSala) {
    sala(endereco);
    estado.abrir = null;
  } else {
    abrirTela(nomeDaTela);
  }

  atualizarLateral(naSala ? null : nomeDaTela);
}

// ---------- início do app ----------

function mostrarErro(erro) {
  console.error(erro);
  app.textContent = 'Não consegui ler a biblioteca. Veja o terminal.';
}

onhashchange = rota;
carregar().then(rota).catch(mostrarErro);
