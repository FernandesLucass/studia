// Tela de configurações.
import { el, estado, enviar } from '../base/util.js';
import { icone } from '../componentes/icones.js';
import { ajuste, ajustar } from '../base/ajustes.js';
import { temaEscolhido, escolherTema } from '../base/tema.js';
import { apagarTudo } from './apagar-tudo.js';
import { botaoImportar } from './importar-copia.js';
import { gerenciarTopicos } from './gerenciar-topicos.js';

const TEMAS = [
  { tema: 'auto', nome: 'Automático', texto: 'Segue o sistema' },
  { tema: 'claro', nome: 'Claro', texto: 'Ambientes iluminados' },
  { tema: 'escuro', nome: 'Escuro', texto: 'Noite e foco' },
];

// ---------- partes da tela ----------

function criarSecao(titulo, texto, ...filhos) {
  return el('section', {},
    el('h2', { textContent: titulo }),
    texto ? el('p', { textContent: texto }) : '',
    ...filhos);
}

function criarCartao(...linhas) {
  return el('div', { className: 'bloco ajustes' }, ...linhas);
}

// texto: texto comum ou um elemento · controle: elemento da direita · simbolo: ícone, opcional
function criarLinha(titulo, texto, controle, simbolo) {
  const textos = el('div', { className: 'ajuste-texto' },
    el('strong', { textContent: titulo }),
    texto ? el('small', {}, texto) : '');

  return el('div', { className: 'ajuste' },
    simbolo ? icone(simbolo) : '',
    textos,
    controle);
}

// ---------- controles ----------

// Em todos os controles, "nome" é o nome da preferência em ajustes.js.

// botão de ligar e desligar; aoMudar é opcional e recebe true ou false
function criarChave(nome, rotulo, aoMudar) {
  function mudar() {
    ajustar(nome, campo.checked);
    if (aoMudar) {
      aoMudar(campo.checked);
    }
  }

  const campo = el('input', {
    type: 'checkbox',
    className: 'chave',
    checked: ajuste(nome),
    ariaLabel: rotulo,
    onchange: mudar,
  });
  campo.setAttribute('role', 'switch');
  return campo;
}

// escala: quanto vale 1 da preferência na barra (volume 0.5 aparece como 50, com escala 100)
function criarDeslizante(nome, rotulo, { maximo, passo, escala, unidade }) {
  function escreverValor() {
    valor.textContent = barra.value + unidade;
  }

  function mudar() {
    ajustar(nome, Number(barra.value) / escala);
    escreverValor();
  }

  const valor = el('output');
  const barra = el('input', {
    type: 'range',
    min: 0,
    max: maximo,
    step: passo,
    ariaLabel: rotulo,
    oninput: mudar,
  });
  barra.value = Math.round(ajuste(nome) * escala);
  escreverValor();

  return el('div', { className: 'deslizante' },
    barra,
    valor);
}

// lista de números para escolher; aoMudar é opcional
function criarEscolha(nome, rotulo, valores, unidade, aoMudar) {
  const atual = ajuste(nome);

  function mudar() {
    ajustar(nome, Number(lista.value));
    if (aoMudar) {
      aoMudar();
    }
  }

  // o valor atual entra na lista mesmo que não seja um dos sugeridos
  const semRepetir = [...new Set([...valores, atual])];
  const emOrdem = semRepetir.sort((valorA, valorB) => valorA - valorB);
  const opcoes = emOrdem.map(valor => el('option', {
    value: valor,
    textContent: String(valor).replace('.', ',') + unidade,
  }));

  const lista = el('select', { ariaLabel: rotulo, onchange: mudar }, ...opcoes);
  lista.value = atual;
  return lista;
}

// ---------- aparência ----------

// desenho em miniatura do app em um tema
function criarMiniatura(tema) {
  return el('span', { className: 'mini ' + tema },
    el('i'),
    el('i'),
    el('i'),
    el('i'),
    el('i'),
    el('i'));
}

function criarBotaoDoTema({ tema, nome, texto }) {
  // o automático mostra os dois temas, lado a lado
  const temasDaPrevia = tema === 'auto' ? ['claro', 'escuro'] : [tema];
  const previa = el('span', { className: 'previa' },
    ...temasDaPrevia.map(criarMiniatura),
    icone('certo'));

  const botao = el('button', { className: 'tema-opcao', onclick: () => escolherTema(tema) },
    previa,
    el('strong', { textContent: nome }),
    el('small', { textContent: texto }));
  botao.dataset.valor = tema;
  return botao;
}

function criarAparencia() {
  const botoes = TEMAS.map(criarBotaoDoTema);
  const bloco = el('div', { className: 'temas' }, ...botoes);

  function marcarEscolhido() {
    for (const botao of botoes) {
      const escolhido = botao.dataset.valor === temaEscolhido();
      botao.setAttribute('aria-pressed', escolhido);
    }
  }

  // o tema também muda fora desta tela; quando ela é fechada, para de acompanhar
  function acompanharTema() {
    if (bloco.isConnected) {
      marcarEscolhido();
    } else {
      removeEventListener('tema', acompanharTema);
    }
  }

  marcarEscolhido();
  addEventListener('tema', acompanharTema);

  return criarSecao(
    'Aparência',
    'O automático alterna entre claro e escuro junto com o seu computador.',
    bloco,
  );
}

// ---------- reprodução e estudo ----------

function criarReproducao() {
  const pausa = criarLinha(
    'Pausa entre as lições',
    'Um respiro antes da próxima',
    criarDeslizante('pausa', 'Pausa entre as lições', {
      maximo: 15,
      passo: 1,
      escala: 1,
      unidade: 's',
    }),
  );

  // a pausa só faz sentido quando a próxima lição começa sozinha
  function atualizarPausa(passaSozinha) {
    pausa.classList.toggle('desligado', !passaSozinha);
  }
  atualizarPausa(ajuste('auto'));

  const passarSozinha = criarLinha(
    'Passar para a próxima lição',
    'Quando uma aula termina, a próxima começa sozinha',
    criarChave('auto', 'Passar para a próxima lição', atualizarPausa),
  );
  const retomar = criarLinha(
    'Continuar de onde parou',
    'Os vídeos abrem no ponto em que você saiu',
    criarChave('retomar', 'Continuar de onde parou'),
  );
  const velocidade = criarLinha(
    'Velocidade',
    'Mudar a velocidade no vídeo também muda aqui',
    criarEscolha('vel', 'Velocidade', [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], 'x'),
  );
  const volume = criarLinha(
    'Volume',
    '',
    criarDeslizante('volume', 'Volume', {
      maximo: 100,
      passo: 5,
      escala: 100,
      unidade: '%',
    }),
  );
  const pulo = criarLinha(
    'Pular',
    'Setas ← → do teclado e clique duplo nos lados do vídeo',
    criarEscolha('pulo', 'Pular', [5, 10, 15, 30], 's'),
  );

  const cartao = criarCartao(
    passarSozinha,
    pausa,
    retomar,
    velocidade,
    volume,
    pulo,
  );
  return criarSecao('Reprodução', 'Vale para todas as aulas que você abrir.', cartao);
}

function criarEstudo() {
  function avisarMudanca() {
    dispatchEvent(new Event('estudou')); // atualiza o foguinho
  }

  const rotulo = 'Meta para contar o dia';
  const meta = criarLinha(
    rotulo,
    'Tempo de vídeo para o foguinho acender. Concluir uma aula também conta',
    criarEscolha('minutos', rotulo, [1, 5, 10, 15, 30, 60], ' min', avisarMudanca),
  );
  return criarSecao('Estudo', '', criarCartao(meta));
}

// ---------- biblioteca ----------

function ehFavorito(chave) {
  return estado.progresso[chave]?.fav;
}

// quantidade de pastas dentro dos cursos, sem contar as pastas dos próprios cursos
function contarPastas(aulas) {
  const pastas = aulas
    .map(chave => chave.slice(0, chave.lastIndexOf('/')))
    .filter(pasta => !estado.cursos.has(pasta));
  return new Set(pastas).size;
}

function criarTotal(numero, texto) {
  return el('div', {},
    el('strong', { textContent: numero.toLocaleString('pt-BR') }),
    el('small', { textContent: texto }));
}

// as anotações não ficam em "estado", então o total é buscado no servidor
function criarTotalDeAnotacoes() {
  const numero = el('strong', { textContent: '…' });

  fetch('/api/notas')
    .then(resposta => resposta.json())
    .then(notasPorAula => {
      numero.textContent = Object.values(notasPorAula).flat().length;
    })
    .catch(erro => {
      numero.textContent = '–';
      console.warn('Sem anotações', erro);
    });

  return el('div', {},
    numero,
    el('small', { textContent: 'Anotações' }));
}

function criarTotais() {
  const cursos = [...estado.cursos.keys()];
  const aulas = [...estado.cursos.values()].flat();

  return el('div', { className: 'totais' },
    criarTotal(cursos.length, 'Cursos'),
    criarTotal(contarPastas(aulas), 'Pastas'),
    criarTotal(aulas.length, 'Lições'),
    criarTotalDeAnotacoes(),
    criarTotal(cursos.filter(ehFavorito).length, 'Cursos favoritos'),
    criarTotal(aulas.filter(ehFavorito).length, 'Lições favoritas'));
}

function criarLinhaDoBanco(sobre) {
  const caminho = el('span', { textContent: '…' });
  quandoChegar(sobre, informacoes => {
    caminho.textContent = informacoes.banco;
  });

  const botaoMostrar = el('button', {
    textContent: 'Mostrar na pasta',
    // "enviar" já avisa do erro, então aqui não é preciso fazer mais nada
    onclick: () => enviar('/api/mostrar-banco', {}).catch(() => {}),
  });
  return criarLinha('Banco de dados', caminho, botaoMostrar, 'banco');
}

function criarLinhaDaCopia() {
  const linkBaixar = el('a', {
    className: 'botao',
    href: '/api/copia',
    download: '',
    textContent: 'Baixar cópia',
  });
  const botoes = el('div', { className: 'ajuste-botoes' },
    botaoImportar(),
    linkBaixar);

  return criarLinha(
    'Cópia de segurança',
    'Guarda cursos, capas, progresso e anotações em um arquivo',
    botoes,
    'baixar',
  );
}

function criarBiblioteca(sobre) {
  const cartao = criarCartao(
    criarTotais(),
    criarLinhaDoBanco(sobre),
    criarLinhaDaCopia(),
  );
  return criarSecao('Biblioteca', '', cartao);
}

// ---------- sobre ----------

// promessa com a versão do app e o caminho do banco
function buscarSobre() {
  const pedido = fetch('/api/sobre').then(resposta => {
    if (!resposta.ok) {
      throw new Error(resposta.status);
    }
    return resposta.json();
  });

  pedido.catch(erro => console.warn('Sem informações do app', erro));
  return pedido;
}

// chama a ação com as informações do app; se o pedido falhar, buscarSobre já avisou no console
function quandoChegar(sobre, acao) {
  sobre.then(acao, () => {});
}

function criarSobre(sobre) {
  const botaoAtualizar = el('button', {
    textContent: 'Procurar atualizações',
    disabled: true,
    title: 'Em breve',
  });
  const linha = criarLinha(
    'Studia',
    'A busca por atualizações chega junto com o instalador do app',
    botaoAtualizar,
    'atualizar',
  );

  quandoChegar(sobre, informacoes => {
    linha.querySelector('strong').textContent = 'Studia ' + informacoes.versao;
  });
  return criarSecao('Sobre', '', criarCartao(linha));
}

// ---------- apagar ----------

function criarApagar() {
  const botaoApagar = el('button', {
    className: 'perigo-leve',
    textContent: 'Apagar…',
    onclick: apagarTudo,
  });
  const linha = criarLinha(
    'Começar do zero',
    'Remove todos os cursos, o progresso, as anotações e as configurações',
    botaoApagar,
  );
  const aviso = el('p', {
    className: 'nota-rodape',
    textContent: 'Seus vídeos e arquivos nunca são apagados, só o que o Studia sabe sobre eles.',
  });

  return criarSecao('Apagar todos os dados', '',
    criarCartao(linha),
    aviso);
}

// ---------- tela ----------

export function config(app) {
  const sobre = buscarSobre();

  const textos = el('div', {},
    el('h1', { textContent: 'Configurações' }),
    el('small', { textContent: 'Deixe o Studia do jeito que você estuda.' }));

  app.replaceChildren(el('div', { className: 'inicio tela-config' },
    el('div', { className: 'topo' }, textos),
    criarAparencia(),
    criarReproducao(),
    criarEstudo(),
    criarSecao(
      'Tópicos',
      'Os blocos que aparecem ao editar um curso. Renomear aqui muda em todos os cursos.',
      criarCartao(gerenciarTopicos()),
    ),
    criarBiblioteca(sobre),
    criarSobre(sobre),
    criarApagar()));
}
