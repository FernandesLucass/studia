// Abre o Studia em uma janela própria, sem terminal e sem navegador.
const path = require('path');
const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron');
const { DADOS } = require('../servidor/pastas');

// O tema, o volume e as outras preferências ficam guardados por endereço, e a porta faz parte
// dele.
// Por isso a porta é sempre a mesma, e diferente da 3000, usada por "node server.js".
const PORTA = 47831;

const PERMISSOES = ['fullscreen', 'clipboard-sanitized-write'];

let janela = null;

// ---------- escolher pasta ----------

// troca o seletor do sistema (zenity, no Linux) pela janela do Electron
async function escolherPasta() {
  const { canceled: cancelou, filePaths: pastas } = await dialog.showOpenDialog(janela, {
    title: 'Escolha a pasta do curso',
    properties: ['openDirectory'],
  });
  return cancelou ? null : pastas[0];
}

// ---------- servidor ----------

async function ligarServidor() {
  // só carrega aqui porque isto abre o banco, e outra janela do Studia pode já estar aberta
  const { ligar } = require('../server');
  const { usarOutraJanela } = require('../servidor/seletor');
  usarOutraJanela(escolherPasta);

  try {
    return await ligar(PORTA);
  } catch (erro) {
    if (erro.code !== 'EADDRINUSE') {
      throw erro;
    }
    // outro programa usa a porta: abre em uma livre, com as preferências padrão
    return ligar(0);
  }
}

// ---------- segurança ----------

// a janela só mostra o Studia; os outros sites abrem no navegador
function abrirForaDaJanela(endereco) {
  if (/^https?:/.test(endereco)) {
    shell.openExternal(endereco);
  }
}

function protegerJanela(origem) {
  janela.webContents.setWindowOpenHandler(({ url }) => {
    abrirForaDaJanela(url);
    return { action: 'deny' };
  });

  janela.webContents.on('will-navigate', (evento, url) => {
    if (new URL(url).origin !== origem) {
      evento.preventDefault();
      abrirForaDaJanela(url);
    }
  });

  session.defaultSession.setPermissionRequestHandler((pagina, permissao, responder) => {
    responder(PERMISSOES.includes(permissao));
  });
}

// ---------- janela ----------

// O navegador pergunta sozinho antes de fechar com algo não salvo.
// O Electron só impede de fechar, então a pergunta precisa ser feita aqui.
function perguntarAntesDeFechar(evento) {
  const CONTINUAR = 0;
  const resposta = dialog.showMessageBoxSync(janela, {
    type: 'warning',
    title: 'Studia',
    message: 'Sair sem salvar?',
    detail: 'As mudanças que você fez serão perdidas.',
    buttons: ['Continuar aqui', 'Sair sem salvar'],
    defaultId: CONTINUAR,
    cancelId: CONTINUAR,
  });

  if (resposta !== CONTINUAR) {
    evento.preventDefault(); // aqui, quer dizer "feche mesmo assim"
  }
}

function criarJanela(endereco) {
  janela = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 480,
    minHeight: 480,
    title: 'Studia',
    icon: path.join(__dirname, '..', 'public', 'img', 'logo.png'),
    backgroundColor: '#121214', // evita um clarão branco enquanto a tela carrega
    webPreferences: {
      autoplayPolicy: 'no-user-gesture-required', // a próxima lição começa sozinha
    },
  });

  janela.webContents.on('will-prevent-unload', perguntarAntesDeFechar);
  janela.on('closed', () => {
    janela = null;
  });

  protegerJanela(endereco);
  janela.loadURL(endereco);
}

// quem abre o Studia de novo vê a janela que já estava aberta
function mostrarJanela() {
  if (!janela) {
    return;
  }
  if (janela.isMinimized()) {
    janela.restore();
  }
  janela.focus();
}

// ---------- começo ----------

async function comecar() {
  await app.whenReady();
  Menu.setApplicationMenu(null); // o Studia já tem o próprio menu

  try {
    const porta = await ligarServidor();
    criarJanela(`http://localhost:${porta}`);
  } catch (erro) {
    console.error(erro);
    dialog.showErrorBox('O Studia não conseguiu abrir', erro.message);
    app.quit();
  }
}

// os arquivos da janela ficam separados: no Windows, "Cache" e "cache" seriam a mesma pasta
app.setPath('userData', path.join(DADOS, 'janela'));

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', mostrarJanela);
  app.on('window-all-closed', () => app.quit());
  comecar();
} else {
  app.quit();
}
