// Banco SQLite: cursos, aulas, notas e durações.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const RAIZ = path.join(__dirname, '..'), CAPAS = path.join(RAIZ, 'capas');
const ARQUIVO = path.join(RAIZ, 'studia.db');
const db = new DatabaseSync(ARQUIVO);

db.exec(`
CREATE TABLE IF NOT EXISTS cursos(id INTEGER PRIMARY KEY, caminho TEXT UNIQUE NOT NULL, ativo INTEGER DEFAULT 1,
  favorito INTEGER DEFAULT 0, titulo TEXT, professor TEXT, topico TEXT, cor INTEGER, capa INTEGER);
CREATE TABLE IF NOT EXISTS aulas(curso_id INTEGER, caminho TEXT, visto INTEGER, pos REAL, dur REAL, em INTEGER, fav INTEGER,
  PRIMARY KEY(curso_id, caminho));
CREATE TABLE IF NOT EXISTS notas(id TEXT PRIMARY KEY, curso_id INTEGER, caminho TEXT, t REAL, html TEXT, txt TEXT,
  criada_em TEXT, editada_em TEXT);
CREATE TABLE IF NOT EXISTS duracoes(arquivo TEXT PRIMARY KEY, segundos REAL);
CREATE TABLE IF NOT EXISTS estudo(dia TEXT, curso_id INTEGER, caminho TEXT, segundos REAL DEFAULT 0, vista INTEGER DEFAULT 0,
  PRIMARY KEY(dia, curso_id, caminho));`);

const um = (sql, ...v) => db.prepare(sql).get(...v);
const varios = (sql, ...v) => db.prepare(sql).all(...v);
const rodar = (sql, ...v) => db.prepare(sql).run(...v);

// ---------- cursos ----------
const cursos = () => varios('SELECT caminho FROM cursos WHERE ativo=1 ORDER BY id').map(c => c.caminho);
const curso = caminho => um('SELECT * FROM cursos WHERE caminho=?', caminho);
const adicionar = caminho => rodar('INSERT INTO cursos(caminho) VALUES(?) ON CONFLICT(caminho) DO UPDATE SET ativo=1', caminho);
const remover = caminho => rodar('UPDATE cursos SET ativo=0 WHERE caminho=?', caminho);

// caminho completo -> curso + caminho relativo (é isso que vai para o banco)
function localizar(chave) {
  const c = varios('SELECT id, caminho FROM cursos ORDER BY ativo DESC, length(caminho) DESC')
    .find(c => chave.startsWith(c.caminho + path.sep));
  return c && { id: c.id, rel: path.relative(c.caminho, chave).split(path.sep).join('/') };
}

// ---------- progresso ----------
function salvarProgresso(chave, v) {
  const c = curso(chave);
  if (c) { // a chave é o próprio curso: favorito e personalização
    rodar('UPDATE cursos SET favorito=? WHERE id=?', Number(!!v.fav), c.id);
    const m = v.meta;
    if (m) rodar('UPDATE cursos SET titulo=?, professor=?, topico=?, cor=?, capa=? WHERE id=?',
      m.titulo ?? null, m.professor ?? null, m.topico ?? null, m.cor ?? null, m.capa || null, c.id);
    return;
  }
  const a = localizar(chave);
  if (a) rodar('INSERT OR REPLACE INTO aulas VALUES(?,?,?,?,?,?,?)',
    a.id, a.rel, Number(!!v.visto), +v.pos || 0, +v.dur || null, +v.em || 0, Number(!!v.fav));
}

// devolve no mesmo formato que a tela já usa
function progresso() {
  const tudo = {};
  for (const c of varios('SELECT * FROM cursos WHERE ativo=1')) {
    const item = tudo[c.caminho] = { visto: false, pos: 0, em: 0, notas: [], fav: !!c.favorito };
    if (c.titulo !== null)
      item.meta = { titulo: c.titulo, professor: c.professor, topico: c.topico, cor: c.cor ?? 200, capa: c.capa || 0 };
    for (const a of varios('SELECT * FROM aulas WHERE curso_id=?', c.id))
      tudo[path.join(c.caminho, a.caminho)] = { visto: !!a.visto, pos: a.pos, dur: a.dur, em: a.em, fav: !!a.fav, notas: [] };
  }
  return tudo;
}
const reiniciar = caminho => rodar('UPDATE aulas SET visto=0, pos=0, em=0 WHERE curso_id=?', curso(caminho).id);

// ---------- histórico de estudo (um registro por aula e por dia) ----------
const hoje = () => new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD, no horário do computador
function somarEstudo(chave, segundos) {
  const a = localizar(chave), s = Math.min(+segundos || 0, 600);
  if (a && s > 0) rodar(`INSERT INTO estudo(dia, curso_id, caminho, segundos) VALUES(?,?,?,?)
    ON CONFLICT DO UPDATE SET segundos=segundos+excluded.segundos`, hoje(), a.id, a.rel, s);
}
// chamar antes de salvarProgresso: só registra quando a aula muda de estado
function registrarVista(chave, visto) {
  const a = localizar(chave);
  if (!a || !!um('SELECT visto FROM aulas WHERE curso_id=? AND caminho=?', a.id, a.rel)?.visto === visto) return;
  if (visto) rodar(`INSERT INTO estudo(dia, curso_id, caminho, vista) VALUES(?,?,?,1)
    ON CONFLICT DO UPDATE SET vista=1`, hoje(), a.id, a.rel);
  else rodar('UPDATE estudo SET vista=0 WHERE dia=? AND curso_id=? AND caminho=?', hoje(), a.id, a.rel); // desmarcou no mesmo dia
}
const estudo = () => varios('SELECT dia, sum(segundos) AS segundos, sum(vista) AS vistas FROM estudo GROUP BY dia ORDER BY dia');

// ---------- notas ----------
const paraTela = n => ({ id: n.id, t: n.t, html: n.html, txt: n.txt, criadaEm: n.criada_em, editadaEm: n.editada_em });
const ORDEM = 'ORDER BY coalesce(t,-1), criada_em';
function ler(chave) {
  const a = localizar(chave);
  return a ? varios(`SELECT * FROM notas WHERE curso_id=? AND caminho=? ${ORDEM}`, a.id, a.rel).map(paraTela) : [];
}
function todas() {
  const tudo = {};
  for (const n of varios(`SELECT n.*, c.caminho AS raiz FROM notas n JOIN cursos c ON c.id=n.curso_id WHERE c.ativo=1 ${ORDEM}`))
    (tudo[path.join(n.raiz, n.caminho)] ||= []).push(paraTela(n));
  return tudo;
}
function salvarNota(chave, { id, t, html }) {
  if (id) return rodar('UPDATE notas SET t=?, html=?, txt=NULL, editada_em=? WHERE id=?', t, html, new Date().toISOString(), id);
  const a = localizar(chave);
  if (!a) throw new Error('Curso não encontrado');
  rodar('INSERT INTO notas VALUES(?,?,?,?,?,NULL,?,NULL)', crypto.randomUUID(), a.id, a.rel, t, html, new Date().toISOString());
}
const apagarNota = id => rodar('DELETE FROM notas WHERE id=?', id);

// ---------- capas e durações ----------
const arquivoCapa = caminho => path.join(CAPAS, curso(caminho).id + '.jpg');
const lerDuracao = a => um('SELECT segundos FROM duracoes WHERE arquivo=?', a)?.segundos;
const gravarDuracao = (a, s) => rodar('INSERT OR REPLACE INTO duracoes VALUES(?,?)', a, s);

// ---------- manutenção ----------
const TABELAS = ['cursos', 'aulas', 'notas', 'duracoes', 'estudo'];
const capaDe = id => path.join(CAPAS, id + '.jpg');

// a cópia é um banco igual ao do app, mais uma tabela com as imagens das capas
function copiar(destino) {
  rodar('VACUUM INTO ?', destino);
  const copia = new DatabaseSync(destino);
  try {
    copia.exec('CREATE TABLE capas(curso_id INTEGER PRIMARY KEY, imagem BLOB)');
    const guardar = copia.prepare('INSERT INTO capas VALUES(?,?)');
    for (const { id } of varios('SELECT id FROM cursos WHERE capa IS NOT NULL'))
      if (fs.existsSync(capaDe(id))) guardar.run(id, fs.readFileSync(capaDe(id)));
  } finally { copia.close(); }
}

// devolve o motivo se o arquivo não servir, ou null se estiver tudo certo
function problemaNaCopia(arquivo) {
  let copia;
  try {
    copia = new DatabaseSync(arquivo, { readOnly: true });
    if (copia.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') return 'Esta cópia está danificada.';
    const tem = new Set(copia.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name));
    if (!TABELAS.every(t => tem.has(t))) return 'Este arquivo não é uma cópia do Studia.';
    if (copia.prepare('PRAGMA user_version').get().user_version > um('PRAGMA user_version').user_version)
      return 'Esta cópia foi feita por uma versão mais nova do Studia.';
    return null;
  } catch { return 'Este arquivo não é uma cópia do Studia.'; }
  finally { copia?.close(); }
}

// troca tudo pelo que está na cópia; se algo falhar, nada muda
function restaurar(arquivo) {
  const colunas = (base, t) => varios(`PRAGMA ${base}.table_info(${t})`).map(c => c.name);
  rodar('ATTACH ? AS copia', arquivo);
  let imagens = null;
  try {
    db.exec('BEGIN');
    try {
      const antes = new Map(varios('SELECT id, caminho FROM cursos').map(c => [c.id, c.caminho]));
      for (const t of TABELAS) {
        const la = colunas('copia', t), comuns = colunas('main', t).filter(c => la.includes(c)).join(', ');
        db.exec(`DELETE FROM main.${t}; INSERT INTO main.${t}(${comuns}) SELECT ${comuns} FROM copia.${t}`);
      }
      if (colunas('copia', 'capas').length) imagens = new Map(varios('SELECT curso_id, imagem FROM copia.capas').map(c => [c.curso_id, c.imagem]));
      // curso sem imagem disponível volta para a capa colorida
      for (const c of varios('SELECT id, caminho FROM main.cursos WHERE capa IS NOT NULL')) {
        const tem = imagens ? imagens.get(c.id) : antes.get(c.id) === c.caminho && fs.existsSync(capaDe(c.id));
        if (!tem) rodar('UPDATE main.cursos SET capa=NULL WHERE id=?', c.id);
      }
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  } finally { db.exec('DETACH copia'); }
  if (imagens?.size) fs.mkdirSync(CAPAS, { recursive: true });
  for (const [id, imagem] of imagens || []) if (imagem) fs.writeFileSync(capaDe(id), imagem);
}
function apagarTudo() {
  db.exec('BEGIN');
  try {
    for (const t of TABELAS) db.exec(`DELETE FROM ${t}`);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  db.exec('VACUUM'); // tira os dados do arquivo de verdade
}

// ---------- importação única dos JSON (só lê, não altera) ----------
function importar() {
  const json = nome => {
    const arq = path.join(RAIZ, nome);
    return fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, 'utf8')) : null;
  };
  const dados = json('dados.json') || { cursos: [], progresso: {} };
  const notas = json('notas.json') ||
    Object.fromEntries(Object.entries(dados.progresso).filter(([, v]) => v.notas?.length).map(([k, v]) => [k, v.notas]));

  for (const c of dados.cursos) {
    adicionar(c);
    if (dados.progresso[c]) salvarProgresso(c, dados.progresso[c]);
    const antiga = path.join(CAPAS, crypto.createHash('sha1').update(c).digest('hex') + '.jpg');
    if (fs.existsSync(antiga)) fs.copyFileSync(antiga, arquivoCapa(c));
  }
  for (const [k, v] of Object.entries(dados.progresso))
    if (!dados.cursos.includes(k)) salvarProgresso(k, v);
  for (const [k, lista] of Object.entries(notas)) {
    const a = localizar(k);
    if (a) for (const n of lista) rodar('INSERT OR IGNORE INTO notas VALUES(?,?,?,?,?,?,?,?)', n.id || crypto.randomUUID(),
      a.id, a.rel, n.t ?? null, n.html ?? null, n.txt ?? null, n.criadaEm ?? null, n.editadaEm ?? null);
  }
  for (const [a, s] of Object.entries(json('duracoes.json') || {})) if (s) gravarDuracao(a, s);
  const total = t => um(`SELECT count(*) AS n FROM ${t}`).n;
  console.log(`Importado: ${total('cursos')} cursos, ${total('aulas')} aulas, ${total('notas')} notas`);
}

if (um('PRAGMA user_version').user_version === 0) {
  db.exec('BEGIN');
  try { importar(); db.exec('PRAGMA user_version=1; COMMIT'); }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

module.exports = { cursos, curso, adicionar, remover, progresso, salvarProgresso, reiniciar, somarEstudo, registrarVista, estudo,
  ler, todas, salvarNota, apagarNota, arquivoCapa, lerDuracao, gravarDuracao, ARQUIVO, copiar, problemaNaCopia, restaurar, apagarTudo };
