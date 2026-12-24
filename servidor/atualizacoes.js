// Pergunta ao GitHub qual é a versão mais nova do Studia. Só roda quando a pessoa clica no botão.
const { version } = require('../package.json');

const REPOSITORIO = 'FernandesLucass/studia';
const ENDERECO = `https://api.github.com/repos/${REPOSITORIO}/releases/latest`;
const PAGINA = `https://github.com/${REPOSITORIO}/releases/latest`;

const TEMPO_LIMITE = 10 * 1000; // em milissegundos

// "v1.10.2" vira [1, 10, 2]; devolve null se não estiver nesse formato
function lerNumeros(versao) {
  const partes = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(versao);
  return partes ? partes.slice(1).map(Number) : null;
}

// compara número por número: como texto, "0.10.0" viria antes de "0.9.0"
function ehMaisNova(versao, atual) {
  const numeros = lerNumeros(versao);
  const numerosAtuais = lerNumeros(atual);

  for (let posicao = 0; posicao < numeros.length; posicao += 1) {
    if (numeros[posicao] !== numerosAtuais[posicao]) {
      return numeros[posicao] > numerosAtuais[posicao];
    }
  }
  return false;
}

// Devolve { situacao }, que pode ser 'nova' (com a versão e a página), 'em dia' ou 'nenhuma'.
// Sem internet, ou com uma resposta estranha, dá erro.
async function procurarAtualizacao() {
  const resposta = await fetch(ENDERECO, {
    headers: { 'User-Agent': 'Studia', Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(TEMPO_LIMITE),
  });

  // o GitHub responde 404 enquanto nenhuma versão foi publicada
  if (resposta.status === 404) {
    return { situacao: 'nenhuma' };
  }
  if (!resposta.ok) {
    throw new Error('O GitHub respondeu ' + resposta.status);
  }

  const { tag_name: etiqueta } = await resposta.json();
  if (!lerNumeros(etiqueta)) {
    throw new Error('Versão em um formato desconhecido');
  }

  if (ehMaisNova(etiqueta, version)) {
    return { situacao: 'nova', versao: etiqueta.replace(/^v/, ''), pagina: PAGINA };
  }
  return { situacao: 'em dia' };
}

module.exports = { procurarAtualizacao };
