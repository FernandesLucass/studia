// Tópicos: a lista que aparece ao editar um curso.
// Cada curso guarda o nome do tópico dele na coluna "topico" da tabela cursos.
const { db, buscarUm, buscarTodos, executar, emTransacao } = require('./conexao');

const SUGERIDOS = ['Programação', 'Design', 'Negócios', 'Idiomas', 'Projetos & Prática'];
const RESERVADO = 'Sem tópico'; // nome usado nas telas para os cursos que não têm tópico
const TAMANHO_MAXIMO = 40;

// ---------- ler e guardar ----------

function topicos() {
  return buscarTodos('SELECT nome FROM topicos').map(linha => linha.nome);
}

// não faz nada se o tópico já estiver na lista
function guardarTopico(nome) {
  executar('INSERT OR IGNORE INTO topicos(nome) VALUES(?)', nome);
}

function guardarSugeridos() {
  SUGERIDOS.forEach(guardarTopico);
}

// garante que todo tópico usado por algum curso esteja na lista
function guardarUsados() {
  db.exec(`
    INSERT OR IGNORE INTO topicos(nome)
    SELECT topico
    FROM cursos
    WHERE topico <> ''`);
}

// Só na primeira vez. Depois disso a lista é da pessoa: um sugerido apagado não volta.
function prepararTopicos() {
  const tabela = buscarUm("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'topicos'");
  if (tabela) {
    return;
  }

  emTransacao(() => {
    db.exec('CREATE TABLE topicos(nome TEXT PRIMARY KEY)');
    guardarSugeridos();
    guardarUsados();
  });
}

// ---------- mudar ----------

// devolve o motivo se o nome não puder ser usado, ou null se estiver tudo certo
function problemaNoNome(nome, nomeAtual) {
  if (!nome) {
    return 'Escreva o nome do tópico.';
  }
  if (nome.length > TAMANHO_MAXIMO) {
    return `O nome pode ter até ${TAMANHO_MAXIMO} letras.`;
  }

  // "design" e "Design" contam como o mesmo nome
  const outros = topicos().filter(topico => topico !== nomeAtual);
  const ocupados = [RESERVADO, ...outros].map(topico => topico.toLowerCase());
  if (ocupados.includes(nome.toLowerCase())) {
    return `Já existe um tópico chamado "${nome}".`;
  }
  return null;
}

function criarTopico(nome) {
  const erro = problemaNoNome(nome);
  if (!erro) {
    guardarTopico(nome);
  }
  return erro;
}

// os cursos do tópico acompanham o nome novo, inclusive os que foram removidos da biblioteca
function renomearTopico(nome, novoNome) {
  const erro = problemaNoNome(novoNome, nome);
  if (!erro) {
    emTransacao(() => {
      executar('UPDATE topicos SET nome = ? WHERE nome = ?', novoNome, nome);
      executar('UPDATE cursos SET topico = ? WHERE topico = ?', novoNome, nome);
    });
  }
  return erro;
}

// os cursos continuam na biblioteca, só ficam sem tópico
function apagarTopico(nome) {
  emTransacao(() => {
    executar('DELETE FROM topicos WHERE nome = ?', nome);
    executar("UPDATE cursos SET topico = '' WHERE topico = ?", nome);
  });
}

module.exports = {
  topicos,
  guardarTopico,
  guardarSugeridos,
  guardarUsados,
  prepararTopicos,
  criarTopico,
  renomearTopico,
  apagarTopico,
};
