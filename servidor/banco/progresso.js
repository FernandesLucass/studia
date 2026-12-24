// Progresso das aulas, favoritos e personalização dos cursos.
const path = require('path');
const { buscarTodos, executar } = require('./conexao');
const { curso, localizar } = require('./cursos');
const { guardarTopico } = require('./topicos');

const COR_PADRAO = 200;

// ---------- salvar ----------

function salvarPersonalizacao(cursoId, meta) {
  const sql = `
    UPDATE cursos
    SET titulo = ?, professor = ?, topico = ?, cor = ?, capa = ?
    WHERE id = ?`;
  executar(
    sql,
    meta.titulo ?? null,
    meta.professor ?? null,
    meta.topico ?? null,
    meta.cor ?? null,
    meta.capa || null,
    cursoId,
  );

  // o tópico pode ter sido criado agora, na tela do curso
  if (meta.topico) {
    guardarTopico(meta.topico);
  }
}

function salvarCurso(cursoId, valor) {
  executar('UPDATE cursos SET favorito = ? WHERE id = ?', Number(Boolean(valor.fav)), cursoId);
  if (valor.meta) {
    salvarPersonalizacao(cursoId, valor.meta);
  }
}

function salvarAula(aula, valor) {
  const sql = `
    INSERT OR REPLACE INTO aulas(curso_id, caminho, visto, pos, dur, em, fav)
    VALUES(?, ?, ?, ?, ?, ?, ?)`;
  executar(
    sql,
    aula.cursoId,
    aula.caminho,
    Number(Boolean(valor.visto)),
    Number(valor.pos) || 0,
    Number(valor.dur) || null,
    Number(valor.em) || 0,
    Number(Boolean(valor.fav)),
  );
}

// a chave é o caminho completo de um curso ou de uma aula
function salvarProgresso(chave, valor) {
  const cursoSalvo = curso(chave);
  if (cursoSalvo) {
    salvarCurso(cursoSalvo.id, valor);
    return;
  }

  const aula = localizar(chave);
  if (aula) {
    salvarAula(aula, valor);
  }
}

// ---------- ler ----------

function cursoParaTela(linha) {
  const item = {
    visto: false,
    pos: 0,
    em: 0,
    notas: [],
    fav: Boolean(linha.favorito),
  };

  // sem título, o curso nunca foi personalizado
  if (linha.titulo !== null) {
    item.meta = {
      titulo: linha.titulo,
      professor: linha.professor,
      topico: linha.topico,
      cor: linha.cor ?? COR_PADRAO,
      capa: linha.capa || 0,
    };
  }
  return item;
}

function aulaParaTela(linha) {
  return {
    visto: Boolean(linha.visto),
    pos: linha.pos,
    dur: linha.dur,
    em: linha.em,
    fav: Boolean(linha.fav),
    notas: [],
  };
}

// devolve no mesmo formato que a tela já usa: { caminho completo: progresso }
function progresso() {
  const tudo = {};

  for (const linhaCurso of buscarTodos('SELECT * FROM cursos WHERE ativo = 1')) {
    tudo[linhaCurso.caminho] = cursoParaTela(linhaCurso);

    const aulas = buscarTodos('SELECT * FROM aulas WHERE curso_id = ?', linhaCurso.id);
    for (const linhaAula of aulas) {
      const caminhoCompleto = path.join(linhaCurso.caminho, linhaAula.caminho);
      tudo[caminhoCompleto] = aulaParaTela(linhaAula);
    }
  }
  return tudo;
}

// ---------- reiniciar ----------

// zera as aulas do curso, mas mantém favoritos e durações
function reiniciar(caminho) {
  const sql = 'UPDATE aulas SET visto = 0, pos = 0, em = 0 WHERE curso_id = ?';
  return executar(sql, curso(caminho).id);
}

module.exports = { progresso, salvarProgresso, reiniciar };
