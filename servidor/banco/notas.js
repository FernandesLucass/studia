// Notas das aulas.
const path = require('path');
const crypto = require('crypto');
const { buscarTodos, executar } = require('./conexao');
const { localizar } = require('./cursos');

// t é o momento do vídeo; as notas sem momento (t nulo) vêm primeiro
const ORDEM = 'ORDER BY coalesce(t, -1), criada_em';

function notaParaTela(linha) {
  return {
    id: linha.id,
    t: linha.t,
    html: linha.html,
    txt: linha.txt,
    criadaEm: linha.criada_em,
    editadaEm: linha.editada_em,
  };
}

// notas de uma aula
function ler(chave) {
  const aula = localizar(chave);
  if (!aula) {
    return [];
  }

  const sql = `SELECT * FROM notas WHERE curso_id = ? AND caminho = ? ${ORDEM}`;
  return buscarTodos(sql, aula.cursoId, aula.caminho).map(notaParaTela);
}

// notas de todos os cursos ativos, no formato { caminho completo da aula: [notas] }
function todas() {
  const linhas = buscarTodos(`
    SELECT notas.*, cursos.caminho AS raiz
    FROM notas
    JOIN cursos ON cursos.id = notas.curso_id
    WHERE cursos.ativo = 1
    ${ORDEM}`);
  const notasPorAula = {};

  for (const linha of linhas) {
    const aula = path.join(linha.raiz, linha.caminho);
    if (!notasPorAula[aula]) {
      notasPorAula[aula] = [];
    }
    notasPorAula[aula].push(notaParaTela(linha));
  }
  return notasPorAula;
}

function editarNota({ id, t, html }) {
  // txt é o formato antigo da nota: depois de editada, só o html vale
  const sql = 'UPDATE notas SET t = ?, html = ?, txt = NULL, editada_em = ? WHERE id = ?';
  executar(sql, t, html, new Date().toISOString(), id);
}

function criarNota(chave, { t, html }) {
  const aula = localizar(chave);
  if (!aula) {
    throw new Error('Curso não encontrado');
  }

  const id = crypto.randomUUID();
  const criadaEm = new Date().toISOString();
  const sql = `
    INSERT INTO notas(id, curso_id, caminho, t, html, criada_em)
    VALUES(?, ?, ?, ?, ?, ?)`;
  executar(sql, id, aula.cursoId, aula.caminho, t, html, criadaEm);
}

// nota com id já existe; sem id, é nova
function salvarNota(chave, nota) {
  if (nota.id) {
    editarNota(nota);
  } else {
    criarNota(chave, nota);
  }
}

function apagarNota(id) {
  return executar('DELETE FROM notas WHERE id = ?', id);
}

module.exports = { ler, todas, salvarNota, apagarNota };
