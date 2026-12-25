// Tela de importar e editar curso.
import {
  el, estado, info, nomeDe, salvar, enviar, carregar, compararNomes,
} from '../base/util.js';
import { icone, iconeDaAula, iconeDoOutro } from '../componentes/icones.js';
import { capa, duracoes, horas, metaDe } from '../base/meta.js';
import { seletorTopico } from './topicos.js';
import { ajustarImagem, TAMANHO_IDEAL } from './ajustar-imagem.js';
import { acoesCurso } from './acoes-curso.js';
import { vigiar, esquecerPendencias } from '../base/saida.js';

const CORES = [200, 230, 265, 320, 355, 25, 150, 175]; // matizes, de 0 a 360

// ---------- imagem da capa ----------

// a imagem que já está salva como capa, para poder ajustar de novo
async function buscarCapaSalva(curso, meta) {
  const endereco = `/api/capa?p=${encodeURIComponent(curso)}&v=${meta.capa}`;
  const resposta = await fetch(endereco);
  if (!resposta.ok) {
    throw new Error(resposta.status);
  }
  return createImageBitmap(await resposta.blob());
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

// tudo o que está na raiz do curso: { nome, ehPasta, aulas, outros }
function listarRaiz(curso, lista) {
  const outros = estado.outros.get(curso);

  const pastas = estado.pastas.get(curso).map(nome => {
    const comeco = `${curso}/${nome}/`;
    return {
      nome,
      ehPasta: true,
      aulas: lista.filter(chave => chave.startsWith(comeco)),
      outros: outros.filter(arquivo => arquivo.startsWith(comeco)),
    };
  });

  function estaNaRaiz(arquivo) {
    return !arquivo.slice(curso.length + 1).includes('/');
  }

  const aulasSoltas = lista
    .filter(estaNaRaiz)
    .map(chave => ({ nome: nomeDe(chave), aulas: [chave], outros: [] }));
  const outrosSoltos = outros
    .filter(estaNaRaiz)
    .map(arquivo => ({ nome: nomeDe(arquivo), aulas: [], outros: [arquivo] }));

  return [...pastas, ...aulasSoltas, ...outrosSoltos]
    .sort((itemA, itemB) => compararNomes(itemA.nome, itemB.nome));
}

function iconeDoItem(item) {
  if (item.ehPasta) {
    return icone('pasta');
  }
  if (item.aulas.length) {
    return iconeDaAula(item.nome);
  }
  return iconeDoOutro(item.nome);
}

function contarArquivos(quantidade) {
  return quantidade === 1 ? '1 arquivo' : `${quantidade} arquivos`;
}

function descreverOutros(item) {
  const quantidade = item.outros.length;
  if (!item.ehPasta) {
    return 'não abre aqui';
  }
  return quantidade === 1 ? '1 não abre aqui' : `${quantidade} não abrem aqui`;
}

// tempo: soma das durações, já em texto; fica vazio enquanto não chega
function descreverItem(item, tempo) {
  const partes = [];

  if (item.ehPasta) {
    partes.push(contarArquivos(item.aulas.length + item.outros.length));
  }
  if (tempo) {
    partes.push(tempo);
  }
  if (item.outros.length) {
    partes.push(descreverOutros(item));
  }
  return partes.join(' · ');
}

function criarLinhaDaRaiz(curso, item) {
  const resumo = el('small', { textContent: descreverItem(item, '') });

  duracoes(curso).then(tempos => {
    const segundos = somar(item.aulas, tempos);
    if (segundos) {
      resumo.textContent = descreverItem(item, horas(segundos));
    }
  });

  return el('div', { className: 'pasta-linha' },
    iconeDoItem(item),
    el('span', { className: 'nome', textContent: item.nome }),
    resumo);
}

function criarConteudo(curso, lista) {
  const itens = listarRaiz(curso, lista);
  const linhas = itens.map(item => criarLinhaDaRaiz(curso, item));

  return el('div', { className: 'bloco' },
    el('h2', { textContent: `Conteúdo (${itens.length})` }),
    ...linhas);
}

function criarTotal(curso, lista) {
  const quantidade = contarArquivos(lista.length + estado.outros.get(curso).length);
  const total = el('small', { textContent: `${quantidade} · calculando duração…` });

  duracoes(curso).then(tempos => {
    total.textContent = `${quantidade} · ${horas(somar(lista, tempos))}`;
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
  let escolhida = null; // a imagem original e o ajuste dela, para poder mudar de novo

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
    botaoAjustar.hidden = !imagem && !meta.capa;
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
    escolhida = null;
    desenhar();
  }

  // só muda a capa quando a pessoa confirma na janela
  function abrirAjuste(original, ajuste) {
    ajustarImagem(original, ajuste, (capaPronta, novoAjuste) => {
      imagem = capaPronta;
      escolhida = { original, ajuste: novoAjuste };
      desenhar();
    });
  }

  async function mudarImagem() {
    const arquivo = campoImagem.files[0];
    campoImagem.value = ''; // para poder escolher o mesmo arquivo outra vez
    if (!arquivo) {
      return;
    }

    try {
      abrirAjuste(await createImageBitmap(arquivo), null);
    } catch (erro) {
      console.warn('Imagem não aberta', erro);
      alert('Não consegui abrir esta imagem. Tente um arquivo JPG ou PNG.');
    }
  }

  async function ajustarDeNovo() {
    if (escolhida) {
      abrirAjuste(escolhida.original, escolhida.ajuste);
      return;
    }

    try {
      abrirAjuste(await buscarCapaSalva(curso, meta), null);
    } catch (erro) {
      console.warn('Capa não aberta', erro);
      alert('Não consegui abrir a imagem da capa.');
    }
  }

  async function gravar() {
    if (imagem) {
      await enviar('/api/capa?p=' + encodeURIComponent(curso), { imagem });
      meta.capa = Date.now();
    }

    info(curso).meta = meta;
    await salvar(curso);
    if (meta.topico && !estado.topicos.includes(meta.topico)) {
      estado.topicos.push(meta.topico); // o servidor já guardou o tópico novo junto com o curso
    }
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
    hidden: true,
    onchange: mudarImagem,
  });
  const botaoEnviar = el('button', {
    textContent: 'Escolher imagem…',
    onclick: () => campoImagem.click(),
  });
  const botaoAjustar = el('button', {
    textContent: 'Ajustar imagem',
    onclick: ajustarDeNovo,
  });
  const dicaDaImagem = el('small', {
    textContent: `Tamanho ideal: ${TAMANHO_IDEAL} ou maior, deitada (16:9).`,
  });
  const botoesDaImagem = el('div', { className: 'botoes-imagem' },
    botaoEnviar,
    botaoAjustar,
    campoImagem);

  const formulario = el('div', { className: 'bloco form-curso' },
    previa,
    criarCampo('Título', meta.titulo, mudarTitulo),
    criarCampo('Professor', meta.professor, mudarProfessor),
    seletorTopico(estado.topicos, meta.topico || '', mudarTopico),
    el('div', { className: 'grupo' }, 'Cor da capa', criarCores(mudarCor)),
    el('div', { className: 'grupo' }, 'Ou use uma imagem', botoesDaImagem, dicaDaImagem));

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
