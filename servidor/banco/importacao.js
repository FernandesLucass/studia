// Importação única dos JSON que o app usava antes do banco (só lê, não altera).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DADOS } = require('../pastas');
const { db, buscarUm, executar, emTransacao } = require('./conexao');
const { adicionar, localizar } = require('./cursos');
const { salvarProgresso } = require('./progresso');
const { gravarDuracao } = require('./duracoes');
const { CAPAS, arquivoCapa } = require('./capas');

// devolve null se o arquivo não existir
function lerJson(nome) {
  const arquivo = path.join(DADOS, nome);
  if (!fs.existsSync(arquivo)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(arquivo, 'utf8'));
}

// antes do notas.json, as notas ficavam junto com o progresso de cada aula
function notasDentroDoProgresso(progresso) {
  const notas = {};
  for (const [chave, valor] of Object.entries(progresso)) {
    if (valor.notas?.length) {
      notas[chave] = valor.notas;
    }
  }
  return notas;
}

// o nome da capa era o sha1 do caminho do curso; agora é o id
function importarCapa(curso) {
  const nomeAntigo = crypto.createHash('sha1').update(curso).digest('hex') + '.jpg';
  const capaAntiga = path.join(CAPAS, nomeAntigo);
  if (fs.existsSync(capaAntiga)) {
    fs.copyFileSync(capaAntiga, arquivoCapa(curso));
  }
}

function importarCursos(cursos, progresso) {
  for (const curso of cursos) {
    adicionar(curso);
    if (progresso[curso]) {
      salvarProgresso(curso, progresso[curso]);
    }
    importarCapa(curso);
  }
}

function importarAulas(cursos, progresso) {
  for (const [chave, valor] of Object.entries(progresso)) {
    if (!cursos.includes(chave)) {
      salvarProgresso(chave, valor);
    }
  }
}

function importarNota(aula, nota) {
  const sql = `
    INSERT OR IGNORE INTO notas(id, curso_id, caminho, t, html, txt, criada_em, editada_em)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?)`;
  executar(
    sql,
    nota.id || crypto.randomUUID(),
    aula.cursoId,
    aula.caminho,
    nota.t ?? null,
    nota.html ?? null,
    nota.txt ?? null,
    nota.criadaEm ?? null,
    nota.editadaEm ?? null,
  );
}

function importarNotas(notasPorAula) {
  for (const [chave, notas] of Object.entries(notasPorAula)) {
    const aula = localizar(chave);
    if (!aula) {
      continue;
    }
    for (const nota of notas) {
      importarNota(aula, nota);
    }
  }
}

function importarDuracoes(duracoes) {
  for (const [arquivo, segundos] of Object.entries(duracoes)) {
    if (segundos) {
      gravarDuracao(arquivo, segundos);
    }
  }
}

function contar(tabela) {
  return buscarUm(`SELECT count(*) AS total FROM ${tabela}`).total;
}

function importar() {
  const { cursos, progresso } = lerJson('dados.json') || { cursos: [], progresso: {} };
  const notas = lerJson('notas.json') || notasDentroDoProgresso(progresso);

  // os cursos vêm primeiro: aulas e notas precisam do id deles
  importarCursos(cursos, progresso);
  importarAulas(cursos, progresso);
  importarNotas(notas);
  importarDuracoes(lerJson('duracoes.json') || {});

  const totais = `${contar('cursos')} cursos, ${contar('aulas')} aulas, ${contar('notas')} notas`;
  console.log(`Importado: ${totais}`);
}

// user_version é um número livre do SQLite: 0 = banco novo, 1 = importação já feita
function importarNaPrimeiraVez() {
  if (buscarUm('PRAGMA user_version').user_version !== 0) {
    return;
  }

  emTransacao(() => {
    importar();
    db.exec('PRAGMA user_version = 1');
  });
}

module.exports = { importarNaPrimeiraVez };
