// Decide qual tela mostrar e controla o tema.
import { el, estado, carregar, recarregarCurso, info, salvar } from './base/util.js';
import { inicio } from './telas/inicio.js';
import { arvore } from './aula/arvore.js';
import { player, soltarVideo } from './aula/player.js';
import { divisor } from './aula/divisor.js';
import { icone } from './componentes/icones.js';
import { atualizarLateral } from './componentes/lateral.js';
import { titulo, esquecerDuracoes } from './base/meta.js';
import { personalizar } from './curso/personalizar.js';
import { tela } from './telas/busca.js';
import { ir } from './base/navegacao.js';
import { favoritos } from './telas/favoritos.js';
import { anotacoes } from './telas/anotacoes.js';
import { config } from './config/config.js';
import { alternarTema } from './base/tema.js';
import { progresso } from './telas/progresso.js';
import { vazio } from './componentes/vazio.js';
import { aoSair, temPendencia } from './base/saida.js';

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

// relerPastas: função que relê a pasta do curso e devolve uma promessa
function criarBotaoAtualizar(relerPastas) {
  async function atualizar() {
    botao.disabled = true;
    botao.classList.add('girando');

    try {
      await relerPastas();
      botao.replaceChildren(icone('certo'));
      setTimeout(() => botao.replaceChildren(icone('atualizar')), 1500);
    } catch (erro) {
      console.warn('Pastas não atualizadas', erro);
      alert('Não consegui ler a pasta do curso. Confira se o disco está conectado.');
    }

    botao.classList.remove('girando');
    botao.disabled = false;
  }

  const botao = el('button', {
    className: 'ferramenta',
    title: 'Atualizar pastas',
    onclick: atualizar,
  }, icone('atualizar'));
  return botao;
}

function mostrarFerramentas(curso, relerPastas) {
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
    criarBotaoAtualizar(relerPastas),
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

function criarSalaVazia(curso) {
  const temOutros = estado.outros.get(curso).length > 0;
  const texto = temOutros
    ? 'O Studia não abre os arquivos deste curso. Se estiverem compactados, descompacte e '
      + 'clique em "Atualizar pastas", no topo.'
    : 'Não encontrei vídeos, PDFs ou imagens na pasta deste curso.';

  return vazio({ simbolo: 'pasta', titulo: 'Nenhuma aula por aqui', texto });
}

function sala(curso) {
  const palco = el('section', { className: 'palco' });
  let aulaAberta = escolherAula(estado.cursos.get(curso));
  let atualizarRodape = () => {};

  function abrirAula(chave) {
    aulaAberta = chave;
    // "menu" muda quando as pastas são atualizadas, por isso é lido só na hora de marcar
    atualizarRodape = player(palco, chave, () => menu.marcar());
  }

  function mostrarAulaAberta() {
    if (aulaAberta) {
      abrirAula(aulaAberta);
    } else {
      soltarVideo();
      palco.replaceChildren(criarSalaVazia(curso));
    }
  }

  // troca a lista ao lado sem interromper a aula que está aberta
  function trocarMenu() {
    const antigo = menu;
    const rolagem = antigo.nav.scrollTop;
    const lista = estado.cursos.get(curso);

    menu = arvore(curso, lista, aulaAberta, abrirAula, antigo.pastasAbertas());
    antigo.nav.replaceWith(menu.nav);
    menu.nav.scrollTop = rolagem;
    menu.marcar();
  }

  async function relerPastas() {
    await recarregarCurso(curso);
    esquecerDuracoes(curso);
    if (!palco.isConnected) {
      return; // a pessoa já foi para outra tela
    }

    const lista = estado.cursos.get(curso);
    if (lista.includes(aulaAberta)) {
      trocarMenu();
      atualizarRodape();
      return;
    }

    // o arquivo da aula aberta saiu da pasta, ou não havia nenhuma aula antes
    aoSair(() => {
      aulaAberta = escolherAula(lista);
      trocarMenu();
      mostrarAulaAberta();
    });
  }

  let menu = arvore(curso, estado.cursos.get(curso), aulaAberta, abrirAula);
  mostrarFerramentas(curso, relerPastas);

  app.replaceChildren(
    el('div', { className: 'sala' },
      palco,
      divisor(),
      menu.nav));

  menu.marcar();
  mostrarAulaAberta();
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

let enderecoAberto = location.hash; // endereço da tela que está aparecendo

// o endereço (depois do #) pode ser: um curso, "tela:nome", "editar:curso" ou vazio (início)
function rota() {
  enderecoAberto = location.hash;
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

// troca de tela, mas pergunta antes se houver algo não salvo
function mudarDeTela() {
  if (!temPendencia()) {
    rota();
    return;
  }

  // o endereço já mudou: volta ao da tela aberta até a pessoa decidir
  const destino = location.hash;
  history.replaceState(null, '', enderecoAberto || location.pathname);

  aoSair(() => {
    if (location.hash === destino) {
      rota();
    } else {
      location.hash = destino;
    }
  });
}

// As telas de adicionar curso usam o mesmo endereço do início (vazio). Nelas, clicar em
// "Painel" ou na logo não muda o endereço, então a troca é feita à mão.
function voltarAoInicio(evento) {
  const linkDoInicio = evento.target.closest('a[href="#"]');
  const jaEstaNoInicio = app.querySelector('.home');

  if (linkDoInicio && !location.hash && !jaEstaNoInicio) {
    evento.preventDefault();
    mudarDeTela();
  }
}

// ao fechar ou recarregar a página, quem pergunta é o navegador
function avisarAoFechar(evento) {
  if (temPendencia()) {
    evento.preventDefault();
  }
}

// ---------- início do app ----------

function mostrarErro(erro) {
  console.error(erro);
  app.textContent = 'Não consegui ler a biblioteca. Veja o terminal.';
}

onhashchange = mudarDeTela;
onbeforeunload = avisarAoFechar;
addEventListener('click', voltarAoInicio);
carregar().then(rota).catch(mostrarErro);
