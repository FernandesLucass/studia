// Botão que restaura uma cópia de segurança.
import { el } from './util.js';
import { confirmar } from './dialogo.js';

async function importar(arquivo) {
  try {
    const r = await fetch('/api/restaurar', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: arquivo });
    if (!r.ok) throw new Error(r.status);
    const { erro } = await r.json();
    if (erro) return alert(erro + ' Nada foi alterado.');
    location.replace('/'); // recarrega já com os dados da cópia
  } catch (e) { console.error(e); alert('Não consegui importar a cópia. Veja o terminal.'); }
}

export function botaoImportar() {
  const campo = el('input', { type: 'file', accept: '.db', hidden: true, onchange: () => {
    const [arquivo] = campo.files;
    campo.value = ''; // permite escolher o mesmo arquivo de novo
    if (arquivo) confirmar('Importar esta cópia?',
      `Os cursos, o progresso e as anotações de agora serão trocados pelos que estão em "${arquivo.name}". Não dá para desfazer.`,
      'Importar', () => importar(arquivo));
  } });
  return el('span', {}, campo, el('button', { textContent: 'Importar', onclick: () => campo.click() }));
}
