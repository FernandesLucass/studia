// Abre o studia.db, cria as tabelas e oferece as funções básicas de consulta.
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const RAIZ = path.join(__dirname, '..', '..');
const ARQUIVO = path.join(RAIZ, 'studia.db');
const TABELAS = ['cursos', 'aulas', 'notas', 'duracoes', 'estudo', 'topicos'];

const db = new DatabaseSync(ARQUIVO);

// O SQLite guarda no banco o texto de cada CREATE TABLE do jeito que está escrito,
// por isso as quebras de linha daqui não devem ser mudadas.
// A tabela topicos é criada em topicos.js, porque já nasce com alguns nomes.
db.exec(`
CREATE TABLE IF NOT EXISTS cursos(id INTEGER PRIMARY KEY, caminho TEXT UNIQUE NOT NULL, ativo INTEGER DEFAULT 1,
  favorito INTEGER DEFAULT 0, titulo TEXT, professor TEXT, topico TEXT, cor INTEGER, capa INTEGER);

CREATE TABLE IF NOT EXISTS aulas(curso_id INTEGER, caminho TEXT, visto INTEGER, pos REAL, dur REAL, em INTEGER, fav INTEGER,
  PRIMARY KEY(curso_id, caminho));

CREATE TABLE IF NOT EXISTS notas(id TEXT PRIMARY KEY, curso_id INTEGER, caminho TEXT, t REAL, html TEXT, txt TEXT,
  criada_em TEXT, editada_em TEXT);

CREATE TABLE IF NOT EXISTS duracoes(arquivo TEXT PRIMARY KEY, segundos REAL);

CREATE TABLE IF NOT EXISTS estudo(dia TEXT, curso_id INTEGER, caminho TEXT, segundos REAL DEFAULT 0, vista INTEGER DEFAULT 0,
  PRIMARY KEY(dia, curso_id, caminho));
`);

// Nas três funções abaixo, cada "?" do SQL é trocado por um dos valores, na ordem.

// primeira linha do resultado, ou undefined se não houver nenhuma
function buscarUm(sql, ...valores) {
  return db.prepare(sql).get(...valores);
}

function buscarTodos(sql, ...valores) {
  return db.prepare(sql).all(...valores);
}

// para comandos que alteram o banco
function executar(sql, ...valores) {
  return db.prepare(sql).run(...valores);
}

// se a função falhar no meio, o banco volta a ficar como estava antes dela
function emTransacao(fazer) {
  db.exec('BEGIN');
  try {
    const resultado = fazer();
    db.exec('COMMIT');
    return resultado;
  } catch (erro) {
    db.exec('ROLLBACK');
    throw erro;
  }
}

module.exports = { RAIZ, ARQUIVO, TABELAS, db, buscarUm, buscarTodos, executar, emTransacao };
