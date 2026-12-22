// Tela de importar e editar curso.
import { el, estado, info, nomeDe, salvar, enviar, carregar } from './util.js';
import { capa, duracoes, horas, metaDe } from './meta.js';
import { seletorTopico } from './topicos.js';
import { acoesCurso } from './acoes-curso.js';

const TOPICOS = ['Programação', 'Design', 'Negócios', 'Idiomas', 'Projetos & Prática'];
const CORES = [200, 230, 265, 320, 355, 25, 150, 175];
const soma = (arquivos, t) => arquivos.reduce((s, k) => s + (t[k] || 0), 0);

async function reduzir(arquivo) {
  const img = await createImageBitmap(arquivo), f = Math.min(1, 1280 / img.width);
  const c = el('canvas', { width: img.width * f, height: img.height * f });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

export function personalizar(app, curso, novo, voltar, editando) {
  const meta = { titulo: nomeDe(curso), professor: '', topico: '', cor: 200, ...metaDe(curso) };
  const lista = estado.cursos.get(curso);
  let imagem = null;

  // botão Cancelar: na edição, só ativa se algo mudou
  const botaoCancelar = el('button', { textContent: 'Cancelar', onclick: () => cancelar() });
  const retrato = () => JSON.stringify({ ...meta, capa: meta.capa || 0 });
  const original = retrato();
  const conferir = () => botaoCancelar.disabled = editando && !imagem && retrato() === original;

  const previa = el('div');
  const desenhar = () => {
    const c = capa(curso, imagem ? { ...meta, capa: 0 } : meta);
    if (imagem) { c.classList.add('foto'); c.style.backgroundImage = `linear-gradient(#0003,#000b),url("${imagem}")`; }
    previa.replaceChildren(c);
    conferir();
  };

  // campos do formulário
  const campo = (rotulo, chave) => {
    const i = el('input', { value: meta[chave], oninput: () => { meta[chave] = i.value; desenhar(); } });
    return el('label', {}, rotulo, i);
  };
  const topicos = new Set([...TOPICOS, ...[...estado.cursos.keys()].map(c => metaDe(c).topico).filter(Boolean)]);
  const topico = seletorTopico(topicos, meta.topico, t => { meta.topico = t; conferir(); });
  const cores = el('div', { className: 'cores' }, ...CORES.map(h => {
    const b = el('button', { title: 'Usar esta cor', onclick: () => { meta.cor = h; meta.capa = 0; imagem = null; desenhar(); } });
    b.style.background = `hsl(${h} 60% 40%)`;
    return b;
  }));
  const arquivo = el('input', { type: 'file', accept: 'image/*', onchange: async () => {
    if (arquivo.files[0]) { imagem = await reduzir(arquivo.files[0]); desenhar(); }
  } });

  // lista das pastas principais
  const grupos = new Map();
  for (const k of lista) {
    const partes = k.slice(curso.length + 1).split('/');
    const nome = partes.length > 1 ? partes[0] : 'Arquivos soltos';
    grupos.set(nome, [...(grupos.get(nome) || []), k]);
  }
  const total = el('small', { textContent: `${lista.length} arquivos · calculando duração…` });
  const linhas = [...grupos].map(([nome, arquivos]) => {
    const resumo = el('small', { textContent: `${arquivos.length} arquivos` });
    duracoes(curso).then(t => { if (soma(arquivos, t)) resumo.textContent += ' · ' + horas(soma(arquivos, t)); });
    return el('div', { className: 'pasta-linha' }, el('span', { textContent: nome }), resumo);
  });
  duracoes(curso).then(t => total.textContent = `${lista.length} arquivos · ${horas(soma(lista, t))}`);

  const gravar = async () => {
    if (imagem) { await enviar('/api/capa?p=' + encodeURIComponent(curso), { imagem }); meta.capa = Date.now(); }
    info(curso).meta = meta; await salvar(curso); voltar();
  };
  const cancelar = async () => {
    if (editando) return personalizar(app, curso, novo, voltar, editando); // desfaz e continua na tela
    if (novo) { await enviar('/api/cursos', { pasta: curso, remover: true }); await carregar(); }
    voltar();
  };

  // montagem da tela: topo, duas colunas e rodapé
  const topo = el('div', { className: 'titulo-linha' },
    el('h1', { textContent: editando ? 'Editar curso' : 'Deixe com a sua cara' }),
    editando ? acoesCurso(curso) : '');

  const esquerda = el('div', { className: 'bloco form-curso' },
    previa,
    campo('Título', 'titulo'),
    campo('Professor', 'professor'),
    topico,
    el('div', { className: 'grupo' }, 'Cor da capa', cores),
    el('label', {}, 'Ou envie uma imagem', arquivo));

  const direita = el('div', { className: 'bloco' },
    el('h2', { textContent: `Conteúdo (${grupos.size})` }), ...linhas);

  const rodape = el('div', { className: 'bloco rodape-importacao' },
    el('div', {}, el('small', { textContent: 'Pasta selecionada' }), el('div', { textContent: curso })),
    el('div', { className: 'barra' }, botaoCancelar,
      el('button', { className: 'principal', textContent: editando ? 'Salvar e fechar' : 'Adicionar à biblioteca', onclick: gravar })));

  desenhar();
  app.replaceChildren(el('div', { className: 'inicio importacao' },
    topo, total, el('div', { className: 'colunas' }, esquerda, direita), rodape));
}