// Cópia de segurança, restauração e apagar tudo.
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const { TABELAS, db, buscarUm, buscarTodos, executar, emTransacao } = require('./conexao');
const { CAPAS, capaPorId } = require('./capas');
const { guardarSugeridos, guardarUsados } = require('./topicos');

const NAO_E_COPIA = 'Este arquivo não é uma cópia do Studia.';

// tabelas criadas depois: as cópias mais antigas não têm, e mesmo assim precisam funcionar
const TABELAS_NOVAS = ['topicos'];
const TABELAS_OBRIGATORIAS = TABELAS.filter(tabela => !TABELAS_NOVAS.includes(tabela));

// ---------- fazer a cópia ----------

function guardarCapas(copia) {
  copia.exec('CREATE TABLE capas(curso_id INTEGER PRIMARY KEY, imagem BLOB)');
  const inserir = copia.prepare('INSERT INTO capas VALUES(?,?)');

  for (const { id } of buscarTodos('SELECT id FROM cursos WHERE capa IS NOT NULL')) {
    const arquivo = capaPorId(id);
    if (fs.existsSync(arquivo)) {
      inserir.run(id, fs.readFileSync(arquivo));
    }
  }
}

// a cópia é um banco igual ao do app, mais uma tabela com as imagens das capas
function copiar(destino) {
  executar('VACUUM INTO ?', destino);

  const copia = new DatabaseSync(destino);
  try {
    guardarCapas(copia);
  } finally {
    copia.close();
  }
}

// ---------- conferir a cópia ----------

function conferirCopia(copia) {
  const { integrity_check: integridade } = copia.prepare('PRAGMA integrity_check').get();
  if (integridade !== 'ok') {
    return 'Esta cópia está danificada.';
  }

  const tabelas = copia.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  const nomes = tabelas.map(tabela => tabela.name);
  if (!TABELAS_OBRIGATORIAS.every(tabela => nomes.includes(tabela))) {
    return NAO_E_COPIA;
  }

  const versaoDaCopia = copia.prepare('PRAGMA user_version').get().user_version;
  const versaoAtual = buscarUm('PRAGMA user_version').user_version;
  if (versaoDaCopia > versaoAtual) {
    return 'Esta cópia foi feita por uma versão mais nova do Studia.';
  }
  return null;
}

// devolve o motivo se o arquivo não servir, ou null se estiver tudo certo
function problemaNaCopia(arquivo) {
  let copia;
  try {
    copia = new DatabaseSync(arquivo, { readOnly: true });
    return conferirCopia(copia);
  } catch {
    // o SQLite dá erro quando o arquivo não é um banco
    return NAO_E_COPIA;
  } finally {
    copia?.close();
  }
}

// ---------- restaurar a cópia ----------
// Durante a restauração há dois bancos abertos: "main" (o do app) e "copia".

function nomesDasColunas(banco, tabela) {
  const colunas = buscarTodos(`PRAGMA ${banco}.table_info(${tabela})`);
  return colunas.map(coluna => coluna.name);
}

function substituirTabela(tabela) {
  // a cópia pode ser de uma versão mais antiga: usa só as colunas que existem nos dois
  const colunasDaCopia = nomesDasColunas('copia', tabela);
  const colunasEmComum = nomesDasColunas('main', tabela)
    .filter(coluna => colunasDaCopia.includes(coluna))
    .join(', ');

  db.exec(`DELETE FROM main.${tabela}`);
  db.exec(`
    INSERT INTO main.${tabela}(${colunasEmComum})
    SELECT ${colunasEmComum}
    FROM copia.${tabela}`);
}

function substituirTopicos() {
  const copiaTemTopicos = nomesDasColunas('copia', 'topicos').length > 0;
  if (copiaTemTopicos) {
    substituirTabela('topicos');
  } else {
    db.exec('DELETE FROM main.topicos');
    guardarSugeridos();
  }
  guardarUsados();
}

// Map de id do curso -> imagem, ou null se a cópia não tiver a tabela de capas
function lerImagensDaCopia() {
  const temTabelaDeCapas = nomesDasColunas('copia', 'capas').length > 0;
  if (!temTabelaDeCapas) {
    return null;
  }

  const linhas = buscarTodos('SELECT curso_id, imagem FROM copia.capas');
  return new Map(linhas.map(linha => [linha.curso_id, linha.imagem]));
}

// curso sem imagem disponível volta para a capa colorida
function limparCapasSemImagem(imagens, caminhosAntigos) {
  function temImagem(curso) {
    if (imagens) {
      return Boolean(imagens.get(curso.id));
    }
    // sem imagens na cópia, a do disco só serve se o id ainda for do mesmo curso
    const mesmoCurso = caminhosAntigos.get(curso.id) === curso.caminho;
    return mesmoCurso && fs.existsSync(capaPorId(curso.id));
  }

  const cursosComCapa = buscarTodos('SELECT id, caminho FROM main.cursos WHERE capa IS NOT NULL');
  for (const curso of cursosComCapa) {
    if (!temImagem(curso)) {
      executar('UPDATE main.cursos SET capa = NULL WHERE id = ?', curso.id);
    }
  }
}

// devolve as imagens das capas que vieram na cópia
function substituirDados() {
  const cursosAntigos = buscarTodos('SELECT id, caminho FROM cursos');
  const caminhosAntigos = new Map(cursosAntigos.map(curso => [curso.id, curso.caminho]));

  for (const tabela of TABELAS_OBRIGATORIAS) {
    substituirTabela(tabela);
  }
  substituirTopicos(); // depois dos cursos, para incluir os tópicos que eles usam

  const imagens = lerImagensDaCopia();
  limparCapasSemImagem(imagens, caminhosAntigos);
  return imagens;
}

function gravarImagens(imagens) {
  if (!imagens || imagens.size === 0) {
    return;
  }

  fs.mkdirSync(CAPAS, { recursive: true });
  for (const [cursoId, imagem] of imagens) {
    if (imagem) {
      fs.writeFileSync(capaPorId(cursoId), imagem);
    }
  }
}

// troca tudo pelo que está na cópia; se algo falhar no banco, nada muda
function restaurar(arquivo) {
  let imagens;

  executar('ATTACH ? AS copia', arquivo);
  try {
    imagens = emTransacao(substituirDados);
  } finally {
    db.exec('DETACH copia');
  }

  gravarImagens(imagens);
}

// ---------- apagar tudo ----------

function apagarTudo() {
  emTransacao(() => {
    for (const tabela of TABELAS) {
      db.exec(`DELETE FROM ${tabela}`);
    }
    guardarSugeridos(); // volta a ser como um app recém-instalado
  });
  db.exec('VACUUM'); // tira os dados do arquivo de verdade
}

module.exports = { copiar, problemaNaCopia, restaurar, apagarTudo };
