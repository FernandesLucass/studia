// Botão que restaura uma cópia de segurança.
import { el } from '../base/util.js';
import { confirmar } from '../componentes/dialogo.js';

async function importar(arquivo) {
  try {
    const resposta = await fetch('/api/restaurar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: arquivo,
    });
    if (!resposta.ok) {
      throw new Error(resposta.status);
    }

    const { erro } = await resposta.json();
    if (erro) {
      alert(erro + ' Nada foi alterado.');
      return;
    }
    location.replace('/'); // recarrega já com os dados da cópia
  } catch (erro) {
    console.error(erro);
    alert('Não consegui importar a cópia. Veja o terminal.');
  }
}

export function botaoImportar() {
  function perguntar() {
    const arquivo = campo.files[0];
    campo.value = ''; // permite escolher o mesmo arquivo de novo
    if (!arquivo) {
      return;
    }

    const aviso = 'Os cursos, o progresso e as anotações de agora serão trocados '
      + `pelos que estão em "${arquivo.name}". Não dá para desfazer.`;
    confirmar('Importar esta cópia?', aviso, 'Importar', () => importar(arquivo));
  }

  // o campo de arquivo fica escondido e é aberto pelo botão
  const campo = el('input', {
    type: 'file',
    accept: '.db',
    hidden: true,
    onchange: perguntar,
  });
  const botao = el('button', { textContent: 'Importar', onclick: () => campo.click() });

  return el('span', {},
    campo,
    botao);
}
