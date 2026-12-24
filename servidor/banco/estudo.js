// Histórico de estudo: um registro por aula e por dia.
const { buscarUm, buscarTodos, executar } = require('./conexao');
const { localizar } = require('./cursos');

const MAXIMO_POR_VEZ = 600; // segundos

// AAAA-MM-DD, no horário do computador
function hoje() {
  return new Date().toLocaleDateString('sv-SE');
}

function somarEstudo(chave, segundos) {
  const aula = localizar(chave);
  const tempo = Math.min(Number(segundos) || 0, MAXIMO_POR_VEZ);
  if (!aula || tempo <= 0) {
    return;
  }

  // "excluded" é a linha que tentamos inserir quando já existia uma
  const sql = `
    INSERT INTO estudo(dia, curso_id, caminho, segundos)
    VALUES(?, ?, ?, ?)
    ON CONFLICT DO UPDATE SET segundos = segundos + excluded.segundos`;
  executar(sql, hoje(), aula.cursoId, aula.caminho, tempo);
}

function aulaEstaVista(aula) {
  const sql = 'SELECT visto FROM aulas WHERE curso_id = ? AND caminho = ?';
  const linha = buscarUm(sql, aula.cursoId, aula.caminho);
  return Boolean(linha && linha.visto);
}

function marcarVistaHoje(aula) {
  const sql = `
    INSERT INTO estudo(dia, curso_id, caminho, vista)
    VALUES(?, ?, ?, 1)
    ON CONFLICT DO UPDATE SET vista = 1`;
  executar(sql, hoje(), aula.cursoId, aula.caminho);
}

// só muda o registro de hoje: se a aula foi vista em outro dia, aquele dia não perde a conta
function desmarcarVistaHoje(aula) {
  const sql = 'UPDATE estudo SET vista = 0 WHERE dia = ? AND curso_id = ? AND caminho = ?';
  executar(sql, hoje(), aula.cursoId, aula.caminho);
}

// chamar antes de salvarProgresso: só registra quando a aula muda de estado
function registrarVista(chave, visto) {
  const aula = localizar(chave);
  if (!aula || aulaEstaVista(aula) === visto) {
    return;
  }

  if (visto) {
    marcarVistaHoje(aula);
  } else {
    desmarcarVistaHoje(aula);
  }
}

// totais de cada dia
function estudo() {
  return buscarTodos(`
    SELECT
      dia,
      sum(segundos) AS segundos,
      sum(vista) AS vistas
    FROM estudo
    GROUP BY dia
    ORDER BY dia`);
}

module.exports = { estudo, somarEstudo, registrarVista };
