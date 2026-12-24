// Banco SQLite: junta os arquivos da pasta banco/ em um lugar só.
// O resto do servidor usa apenas este arquivo, com require('./banco').
const conexao = require('./banco/conexao');
const cursos = require('./banco/cursos');
const progresso = require('./banco/progresso');
const estudo = require('./banco/estudo');
const notas = require('./banco/notas');
const capas = require('./banco/capas');
const duracoes = require('./banco/duracoes');
const manutencao = require('./banco/manutencao');
const topicos = require('./banco/topicos');
const { importarNaPrimeiraVez } = require('./banco/importacao');

topicos.prepararTopicos(); // antes da importação, que já pode trazer cursos com tópico
importarNaPrimeiraVez();

module.exports = {
  ARQUIVO: conexao.ARQUIVO,

  cursos: cursos.cursos,
  curso: cursos.curso,
  adicionar: cursos.adicionar,
  remover: cursos.remover,

  progresso: progresso.progresso,
  salvarProgresso: progresso.salvarProgresso,
  reiniciar: progresso.reiniciar,

  estudo: estudo.estudo,
  somarEstudo: estudo.somarEstudo,
  registrarVista: estudo.registrarVista,

  ler: notas.ler,
  todas: notas.todas,
  salvarNota: notas.salvarNota,
  apagarNota: notas.apagarNota,

  topicos: topicos.topicos,
  criarTopico: topicos.criarTopico,
  renomearTopico: topicos.renomearTopico,
  apagarTopico: topicos.apagarTopico,

  arquivoCapa: capas.arquivoCapa,

  lerDuracao: duracoes.lerDuracao,
  gravarDuracao: duracoes.gravarDuracao,

  copiar: manutencao.copiar,
  problemaNaCopia: manutencao.problemaNaCopia,
  restaurar: manutencao.restaurar,
  apagarTudo: manutencao.apagarTudo,
};
