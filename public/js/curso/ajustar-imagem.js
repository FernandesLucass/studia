// Janela para escolher o tamanho e a posição da imagem na capa.
import { el } from '../base/util.js';

// tamanho da capa que é salva
const LARGURA = 1280;
const ALTURA = 720;

export const TAMANHO_IDEAL = `${LARGURA} × ${ALTURA}`;

const ZOOM_MAXIMO = 3;
const PASSO_DO_TECLADO = 20;

const DIRECOES = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

// zoom 1: a imagem preenche a capa inteira, sem sobrar espaço
function escalaParaPreencher(imagem) {
  return Math.max(LARGURA / imagem.width, ALTURA / imagem.height);
}

// zoom em que a imagem aparece inteira, mesmo que sobre espaço dos lados
function zoomParaCaber(imagem) {
  const escalaParaCaber = Math.min(LARGURA / imagem.width, ALTURA / imagem.height);
  return escalaParaCaber / escalaParaPreencher(imagem);
}

function limitar(valor, minimo, maximo) {
  return Math.min(maximo, Math.max(minimo, valor));
}

function desenharNoCentro(pincel, imagem, escala, x = 0, y = 0) {
  const largura = imagem.width * escala;
  const altura = imagem.height * escala;
  const esquerda = (LARGURA - largura) / 2 + x;
  const topo = (ALTURA - altura) / 2 + y;
  pincel.drawImage(imagem, esquerda, topo, largura, altura);
}

// a imagem é pequena quando precisa ser esticada para preencher a capa
function criarAvisoDeTamanho(imagem) {
  const tamanho = `Sua imagem: ${imagem.width} × ${imagem.height}.`;
  const pequena = escalaParaPreencher(imagem) > 1;

  return el('small', {
    className: pequena ? 'imagem-pequena' : '',
    textContent: pequena
      ? `${tamanho} Ela é menor que o ideal (${TAMANHO_IDEAL}) e pode ficar embaçada.`
      : `${tamanho} Tem um bom tamanho para a capa.`,
  });
}

// a própria imagem desfocada, para ocupar o espaço que sobra dos lados
function criarFundo(imagem) {
  const fundo = el('canvas', { width: LARGURA, height: ALTURA });
  const pincel = fundo.getContext('2d');

  pincel.fillStyle = '#222'; // aparece nas partes transparentes da imagem
  pincel.fillRect(0, 0, LARGURA, ALTURA);
  pincel.filter = 'blur(40px) brightness(0.6)';
  // um pouco maior que a capa, para o desfoque não clarear as bordas
  desenharNoCentro(pincel, imagem, escalaParaPreencher(imagem) * 1.2);
  return fundo;
}

// imagem: ImageBitmap · ajuste: { zoom, x, y } de antes, ou null para começar do zero
// aoUsar recebe a capa pronta, em texto (data URL), e o ajuste escolhido
export function ajustarImagem(imagem, ajuste, aoUsar) {
  const { zoom, x, y } = ajuste || { zoom: 1, x: 0, y: 0 };
  const atual = { zoom, x, y };
  const fundo = criarFundo(imagem);
  let ultimoPonto = null; // onde o mouse estava, enquanto arrasta

  const tela = el('canvas', {
    className: 'ajuste-imagem',
    width: LARGURA,
    height: ALTURA,
    tabIndex: 0,
    ariaLabel: 'Capa. Arraste ou use as setas do teclado para mudar a posição',
    onpointerdown: comecarArrasto,
    onpointermove: arrastar,
    onpointerup: terminarArrasto,
    onpointercancel: terminarArrasto,
    onkeydown: moverComTeclado,
  });
  tela.setAttribute('role', 'img');

  const barra = el('input', {
    type: 'range',
    min: zoomParaCaber(imagem),
    max: ZOOM_MAXIMO,
    step: 'any',
    ariaLabel: 'Tamanho da imagem',
    oninput: () => mudarZoom(Number(barra.value)),
  });

  function desenhar() {
    const pincel = tela.getContext('2d');
    const escala = escalaParaPreencher(imagem) * atual.zoom;
    pincel.drawImage(fundo, 0, 0);
    desenharNoCentro(pincel, imagem, escala, atual.x, atual.y);
    barra.value = atual.zoom;
  }

  // a imagem só anda até a borda dela encostar na borda da capa
  function mover(novoX, novoY) {
    const escala = escalaParaPreencher(imagem) * atual.zoom;
    const folgaX = Math.abs(imagem.width * escala - LARGURA) / 2;
    const folgaY = Math.abs(imagem.height * escala - ALTURA) / 2;
    atual.x = limitar(novoX, -folgaX, folgaX);
    atual.y = limitar(novoY, -folgaY, folgaY);
    desenhar();
  }

  // a posição acompanha o tamanho, para o meio da capa continuar no mesmo ponto da imagem
  function mudarZoom(novoZoom) {
    const proporcao = novoZoom / atual.zoom;
    atual.zoom = novoZoom;
    mover(atual.x * proporcao, atual.y * proporcao);
  }

  function voltarAoZoom(novoZoom) {
    atual.zoom = novoZoom;
    mover(0, 0);
  }

  function comecarArrasto(evento) {
    tela.setPointerCapture(evento.pointerId); // continua arrastando fora da imagem
    ultimoPonto = { x: evento.clientX, y: evento.clientY };
  }

  function arrastar(evento) {
    if (!ultimoPonto) {
      return;
    }

    // a capa aparece menor do que é, então o movimento precisa ser aumentado
    const proporcao = LARGURA / tela.clientWidth;
    const andouX = (evento.clientX - ultimoPonto.x) * proporcao;
    const andouY = (evento.clientY - ultimoPonto.y) * proporcao;
    ultimoPonto = { x: evento.clientX, y: evento.clientY };
    mover(atual.x + andouX, atual.y + andouY);
  }

  function terminarArrasto() {
    ultimoPonto = null;
  }

  function moverComTeclado(evento) {
    const direcao = DIRECOES[evento.key];
    if (!direcao) {
      return;
    }

    evento.preventDefault(); // senão, a janela também rola
    const [horizontal, vertical] = direcao;
    mover(
      atual.x + horizontal * PASSO_DO_TECLADO,
      atual.y + vertical * PASSO_DO_TECLADO,
    );
  }

  function usar() {
    aoUsar(tela.toDataURL('image/jpeg', 0.85), { ...atual });
    janela.close();
  }

  const tamanhos = el('div', { className: 'ajuste-tamanho' },
    el('button', { textContent: 'Inteira', onclick: () => voltarAoZoom(zoomParaCaber(imagem)) }),
    el('button', { textContent: 'Preencher', onclick: () => voltarAoZoom(1) }),
    barra);
  const botoes = el('div', { className: 'barra' },
    el('button', { textContent: 'Cancelar', onclick: () => janela.close() }),
    el('button', { className: 'principal', textContent: 'Usar imagem', onclick: usar }));

  const janela = el('dialog', { className: 'dialogo janela-imagem' },
    el('h2', { textContent: 'Ajustar imagem' }),
    el('p', { textContent: 'Arraste para mudar a posição e use a barra para o tamanho.' }),
    tela,
    tamanhos,
    criarAvisoDeTamanho(imagem),
    botoes);

  janela.onclose = () => janela.remove();
  desenhar();
  document.body.append(janela);
  janela.showModal();
}
