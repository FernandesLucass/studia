// Durações já medidas, para não chamar o ffprobe toda vez.
const { buscarUm, executar } = require('./conexao');

// devolve undefined se o arquivo ainda não foi medido
function lerDuracao(arquivo) {
  const linha = buscarUm('SELECT segundos FROM duracoes WHERE arquivo = ?', arquivo);
  return linha?.segundos;
}

function gravarDuracao(arquivo, segundos) {
  const sql = 'INSERT OR REPLACE INTO duracoes(arquivo, segundos) VALUES(?, ?)';
  return executar(sql, arquivo, segundos);
}

module.exports = { lerDuracao, gravarDuracao };
