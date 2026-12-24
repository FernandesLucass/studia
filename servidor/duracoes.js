// Descobre a duração dos vídeos com o ffprobe e guarda no banco.
const banco = require('./banco');
const { rodar } = require('./programas');

const VIDEO_OU_AUDIO = /\.(mp4|m4v|mov|webm|mkv|ts|avi|wmv|flv|mp3|m4a)$/i;

// poucas ao mesmo tempo: um HD fica muito lento quando lê vários arquivos juntos
const MEDICOES_JUNTAS = 2;

const TEMPO_LIMITE = 20 * 1000; // em milissegundos

// ---------- medir um arquivo ----------

// Medições que passaram do tempo e ainda não terminaram. Com o disco travado, o sistema só
// consegue encerrar o ffprobe quando o disco volta a responder.
let presas = 0;

// devolve os segundos, ou 0 se não conseguir medir
function medir(arquivo) {
  const argumentos = [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'csv=p=0',
    arquivo,
  ];

  return new Promise(resolver => {
    let passouDoTempo = false;

    const processo = rodar('ffprobe', argumentos, (erro, saida) => {
      clearTimeout(limite);
      if (passouDoTempo) {
        presas -= 1;
        return;
      }
      resolver(erro ? 0 : parseFloat(saida) || 0);
    });

    const limite = setTimeout(() => {
      passouDoTempo = true;
      presas += 1;
      processo.kill('SIGKILL');
      resolver(0);
    }, TEMPO_LIMITE);
  });
}

async function medirEGuardar(arquivo) {
  // com uma medição presa, começar outras só deixaria o disco mais ocupado
  if (presas > 0) {
    return 0;
  }

  const segundos = await medir(arquivo);
  if (segundos) {
    banco.gravarDuracao(arquivo, segundos);
  }
  return segundos;
}

// ---------- fila ----------

// uma fila só para todos os cursos, com itens { arquivo, resolver }
const fila = [];
let trabalhando = 0;

// arquivo -> promessa da medição, para não medir o mesmo arquivo duas vezes
const pedidos = new Map();

async function trabalhar() {
  trabalhando += 1;

  while (fila.length > 0) {
    const { arquivo, resolver } = fila.pop(); // o último: é do curso aberto por último
    const segundos = await medirEGuardar(arquivo).catch(erro => {
      console.warn('Não consegui medir', arquivo, erro.message);
      return 0;
    });

    pedidos.delete(arquivo);
    resolver(segundos);
  }

  trabalhando -= 1;
}

// promessa com os segundos
function pedirMedicao(arquivo) {
  if (!pedidos.has(arquivo)) {
    const pedido = new Promise(resolver => fila.push({ arquivo, resolver }));
    pedidos.set(arquivo, pedido);

    if (trabalhando < MEDICOES_JUNTAS) {
      trabalhar();
    }
  }
  return pedidos.get(arquivo);
}

async function duracoes(arquivos) {
  const resultado = {};

  const buscas = arquivos
    .filter(arquivo => VIDEO_OU_AUDIO.test(arquivo))
    .map(async arquivo => {
      resultado[arquivo] = banco.lerDuracao(arquivo) || await pedirMedicao(arquivo);
    });

  await Promise.all(buscas);
  return resultado;
}

module.exports = { duracoes };
