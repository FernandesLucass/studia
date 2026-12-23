// Funções e estado usados por todas as telas.
export const estado = { cursos: new Map(), progresso: {} };
export const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
export const nomeDe = c => c.split('/').pop();
export const info = k => estado.progresso[k] ??= { visto: false, pos: 0, em: 0, notas: [] };
export const feitos = l => l.filter(k => estado.progresso[k]?.visto).length;
export const tipo = k => /\.pdf$/i.test(k) ? ['📄', 'iframe'] : /\.(png|jpe?g|gif|webp)$/i.test(k) ? ['🖼️', 'img']
  : /\.(mp3|m4a)$/i.test(k) ? ['🎵', 'video'] : ['🎬', 'video'];
export const enviar = (url, obj) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) })
  .then(r => { if (!r.ok) throw new Error(r.status); }).catch(e => { alert('Não consegui salvar. Veja o terminal.'); throw e; });
export const salvar = k => enviar('/api/progresso', { chave: k, valor: info(k) })
  .then(() => dispatchEvent(new Event('estudou'))); // atualiza o foguinho
export async function carregar() {
  const { cursos, progresso } = await (await fetch('/api/biblioteca')).json();
  estado.progresso = progresso;
  estado.cursos = new Map(cursos.map(c => [c.pasta, c.arquivos.sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }))]));
}

// quantos dias se passaram desde uma data (0 = hoje, 1 = ontem)
export const diasAtras = data => {
  const dia = d => new Date(d).setHours(0, 0, 0, 0);
  return Math.round((dia(Date.now()) - dia(data)) / 864e5);
};

// todos os arquivos contam para concluir a pasta
export const principais = lista => lista;

// iniciada = marcada como vista, ou vídeo com mais de 1 segundo reproduzido
export const iniciada = k => {
  const d = estado.progresso[k];
  return !!d && (d.visto || d.pos > 1);
};
