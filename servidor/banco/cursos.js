// Cursos: cada um é uma pasta do computador.
const path = require('path');
const { buscarUm, buscarTodos, executar } = require('./conexao');

// caminhos dos cursos que aparecem na biblioteca
function cursos() {
  const linhas = buscarTodos('SELECT caminho FROM cursos WHERE ativo = 1 ORDER BY id');
  return linhas.map(linha => linha.caminho);
}

function curso(caminho) {
  return buscarUm('SELECT * FROM cursos WHERE caminho = ?', caminho);
}

// se o curso já existiu e foi removido, volta com o progresso que tinha
function adicionar(caminho) {
  const sql = `
    INSERT INTO cursos(caminho)
    VALUES(?)
    ON CONFLICT(caminho) DO UPDATE SET ativo = 1`;
  return executar(sql, caminho);
}

// só esconde: o progresso e as notas continuam no banco
function remover(caminho) {
  return executar('UPDATE cursos SET ativo = 0 WHERE caminho = ?', caminho);
}

// Caminho completo -> curso + caminho relativo (é isso que vai para o banco).
// Devolve null se o caminho não estiver dentro de nenhum curso.
function localizar(caminhoCompleto) {
  // o caminho mais longo vem antes: vale o curso mais próximo se um estiver dentro do outro
  const todos = buscarTodos(`
    SELECT id, caminho
    FROM cursos
    ORDER BY ativo DESC, length(caminho) DESC`);

  const dono = todos.find(item => caminhoCompleto.startsWith(item.caminho + path.sep));
  if (!dono) {
    return null;
  }

  // no banco a barra é sempre "/", mesmo no Windows
  const relativo = path.relative(dono.caminho, caminhoCompleto).split(path.sep).join('/');
  return { cursoId: dono.id, caminho: relativo };
}

module.exports = { cursos, curso, adicionar, remover, localizar };
