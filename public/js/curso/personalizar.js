// Tela de importar e editar curso.
import { el, estado, info, nomeDe, salvar, enviar, carregar } from '../base/util.js';
import { capa, duracoes, horas, metaDe } from '../base/meta.js';
import { seletorTopico } from './topicos.js';
import { acoesCurso } from './acoes-curso.js';
import { vigiar, esquecerPendencias } from '../base/saida.js';

const TOPICOS = ['Programação', 'Design', 'Negócios', 'Idiomas', 'Projetos & Prática'];
const CORES = [200, 230, 265, 320, 355, 25, 150, 175]; // matizes, de 0 a 360
const LARGURA_MAXIMA = 1280;

// ---------- imagem da capa ----------

// diminui a imagem, se for grande, e devolve o conteúdo dela em texto (data URL)
async function reduzir(arquivo) {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, LARGURA_MAXIMA / imagem.width);
  const tela = el('canvas', {
    width: imagem.width * escala,
    height: imagem.height * escala,
  });

  tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height);
  return tela.toDataURL('image/jpeg', 0.85);
}

// imagem: a que acabou de ser escolhida e ainda não foi salva, ou null
function criarPrevia(curso, meta, imagem) {
  if (!imagem) {
    return capa(curso, meta);
  }

  const previa = capa(curso, { ...meta, capa: 0 });
  previa.classList.add('foto');
  previa.style.backgroundImage = `linear-gradient(#0003,#000b),url("${imagem}")`;
  return previa;
}

// ---------- campos do formulário ----------

function criarCampo(rotulo, valor, aoDigitar) {
  const campo = el('input', {
    value: valor,
    oninput: () => aoDigitar(campo.value),
  });
  return el('label', {}, rotulo, campo);
}

// os tópicos sugeridos e os que já são usados em outros cursos, sem repetir
function listarTopicos() {
  const usados = [...estado.cursos.keys()]
    .map(curso => metaDe(curso).topico)
    .filter(Boolean);
  return new Set([...TOPICOS, ...usados]);
}

function criarCores(aoEscolher) {
  const botoes = CORES.map(cor => {
    const botao = el('button', {
      title: 'Usar esta cor',
      onclick: () => aoEscolher(cor),
    });
    botao.style.background = `hsl(${cor} 60% 40%)`;
    return botao;
  });
  return el('div', { className: 'cores' }, ...botoes);
}

// ---------- conteúdo do curso ----------

// soma das durações, em segundos
function somar(arquivos, tempos) {
  return arquivos.reduce((soma, chave) => soma + (tempos[chave] || 0), 0);
}

// Map de pasta principal → arquivos dela
function agruparPorPasta(curso, lista) {
  const grupos = new Map();

  for (const chave of lista) {
    const partes = chave.slice(curso.length + 1).split('/');
    const nome = partes.length > 1 ? partes[0] : 'Arquivos soltos';
    const arquivos = grupos.get(nome) || [];
    grupos.set(nome, [...arquivos, chave]);
  }
  return grupos;
}

function criarLinhaDaPasta(curso, nome, arquivos) {
  const resumo = el('small', { textContent: `${arquivos.length} arquivos` });

  duracoes(curso).then(tempos => {
    const segundos = somar(arquivos, tempos);
    if (segundos) {
      resumo.textContent += ' · ' + horas(segundos);
    }
  });

  return el('div', { className: 'pasta-linha' },
    el('span', { textContent: nome }),
    resumo);
}

function criarConteudo(curso, lista) {
  const grupos = agruparPorPasta(curso, lista);
  const linhas = [...grupos].map(([nome, arquivos]) => {
    return criarLinhaDaPasta(curso, nome, arquivos);
  });

  return el('div', { className: 'bloco' },
    el('h2', { textContent: `Conteúdo (${grupos.size})` }),
    ...linhas);
}

function criarTotal(curso, lista) {
  const total = el('small', { textContent: `${lista.length} arquivos · calculando duração…` });

  duracoes(curso).then(tempos => {
    total.textContent = `${lista.length} arquivos · ${horas(somar(lista, tempos))}`;
  });
  return total;
}

// ---------- tela ----------

function criarTopo(curso, editando) {
  return el('div', { className: 'titulo-linha' },
    el('h1', { textContent: editando ? 'Editar curso' : 'Deixe com a sua cara' }),
    editando ? acoesCurso(curso) : '');
}

function criarRodape(curso, botaoCancelar, botaoSalvar) {
  const pasta = el('div', {},
    el('small', { textContent: 'Pasta selecionada' }),
    el('div', { textContent: curso }));
  const barra = el('div', { className: 'barra' },
    botaoCancelar,
    botaoSalvar);

  return el('div', { className: 'bloco rodape-importacao' },
    pasta,
    barra);
}

// o curso entra no banco assim que a pasta é escolhida; isto tira ele de lá
export async function desfazerImportacao(curso) {
  await enviar('/api/cursos', { pasta: curso, remover: true });
  await carregar();
}

// novo: o curso acabou de ser importado · voltar: abre a tela anterior
// editando: o curso já estava na biblioteca
export function personalizar(app, curso, novo, voltar, editando) {
  const padrao = { titulo: nomeDe(curso), professor: '', topico: '', cor: 200 };
  const meta = { ...padrao, ...metaDe(curso) };
  const lista = estado.cursos.get(curso);
  const original = retrato();
  let imagem = null; // capa nova, ainda não enviada

  const previa = el('div');
  const botaoCancelar = el('button', { textContent: 'Cancelar', onclick: cancelar });
  const botaoSalvar = el('button', {
    className: 'principal',
    textContent: editando ? 'Salvar e fechar' : 'Adicionar à biblioteca',
    onclick: gravar,
  });

  // os dados em texto, para saber se algo mudou
  function retrato() {
    return JSON.stringify({ ...meta, capa: meta.capa || 0 });
  }

  function mudou() {
    return Boolean(imagem) || retrato() !== original;
  }

  // na edição, o botão Cancelar só fica ativo se algo mudou
  function conferir() {
    botaoCancelar.disabled = editando && !mudou();
  }

  function desenhar() {
    previa.replaceChildren(criarPrevia(curso, meta, imagem));
    conferir();
  }

  function mudarTitulo(valor) {
    meta.titulo = valor;
    desenhar();
  }

  function mudarProfessor(valor) {
    meta.professor = valor;
    desenhar();
  }

  function mudarTopico(topico) {
    meta.topico = topico;
    conferir();
  }

  // a cor substitui a imagem da capa
  function mudarCor(cor) {
    meta.cor = cor;
    meta.capa = 0;
    imagem = null;
    desenhar();
  }

  async function mudarImagem() {
    const arquivo = campoImagem.files[0];
    if (arquivo) {
      imagem = await reduzir(arquivo);
      desenhar();
    }
  }

  async function gravar() {
    if (imagem) {
      await enviar('/api/capa?p=' + encodeURIComponent(curso), { imagem });
      meta.capa = Date.now();
    }

    info(curso).meta = meta;
    await salvar(curso);
    esquecerPendencias();
    voltar();
  }

  async function cancelar() {
    if (editando) {
      personalizar(app, curso, novo, voltar, editando); // desfaz e continua na tela
      return;
    }

    if (novo) {
      await desfazerImportacao(curso);
    }
    voltar();
  }

  const campoImagem = el('input', {
    type: 'file',
    accept: 'image/*',
    onchange: mudarImagem,
  });

  const formulario = el('div', { className: 'bloco form-curso' },
    previa,
    criarCampo('Título', meta.titulo, mudarTitulo),
    criarCampo('Professor', meta.professor, mudarProfessor),
    seletorTopico(listarTopicos(), meta.topico, mudarTopico),
    el('div', { className: 'grupo' }, 'Cor da capa', criarCores(mudarCor)),
    el('label', {}, 'Ou envie uma imagem', campoImagem));

  const colunas = el('div', { className: 'colunas' },
    formulario,
    criarConteudo(curso, lista));

  const tela = el('div', { className: 'inicio importacao' },
    criarTopo(curso, editando),
    criarTotal(curso, lista),
    colunas,
    criarRodape(curso, botaoCancelar, botaoSalvar));

  if (novo) {
    vigiar(tela, {
      temMudanca: () => true, // o curso só fica se a pessoa confirmar
      descartar: () => desfazerImportacao(curso),
      titulo: 'Sair sem adicionar o curso?',
      texto: 'Este curso ainda não foi adicionado à sua biblioteca.',
      botao: 'Sair sem adicionar',
    });
  } else {
    vigiar(tela, {
      temMudanca: mudou,
      descartar: () => {}, // nada foi enviado ainda, então não há o que desfazer
      titulo: 'Sair sem salvar o curso?',
      texto: 'As mudanças que você fez neste curso serão perdidas.',
      botao: 'Sair sem salvar',
    });
  }

  desenhar();
  app.replaceChildren(tela);
}
