// Abre a janela de "escolher pasta" do sistema operacional.
const { execFile } = require('child_process');
const { comBarras } = require('./caminhos');

const SCRIPT_WINDOWS = [
  '[Console]::OutputEncoding=[Text.Encoding]::UTF8',
  'Add-Type -AssemblyName System.Windows.Forms',
  '$d=New-Object System.Windows.Forms.FolderBrowserDialog',
  "if($d.ShowDialog() -eq 'OK'){$d.SelectedPath}",
].join('; ');

const COMANDOS = {
  linux: {
    programa: 'zenity',
    argumentos: ['--file-selection', '--directory', '--title=Escolha a pasta do curso'],
  },
  darwin: {
    programa: 'osascript',
    argumentos: ['-e', 'POSIX path of (choose folder)'],
  },
  win32: {
    programa: 'powershell',
    argumentos: ['-NoProfile', '-STA', '-Command', SCRIPT_WINDOWS],
  },
};

const CODIGO_CANCELADO = 1;

// função que abre outra janela de escolher pasta; o Electron usa a dele
let outraJanela = null;

// abrir(): promessa com o caminho da pasta, ou null se a pessoa cancelou
function usarOutraJanela(abrir) {
  outraJanela = abrir;
}

// promessa com { pasta } (null se a pessoa cancelou) ou { indisponivel: true }
async function escolherPasta() {
  if (outraJanela) {
    const pasta = await outraJanela();
    return { pasta: pasta ? comBarras(pasta) : null };
  }
  return abrirJanelaDoSistema();
}

function abrirJanelaDoSistema() {
  return new Promise(resolver => {
    const comando = COMANDOS[process.platform];
    if (!comando) {
      resolver({ indisponivel: true });
      return;
    }

    const env = { ...process.env, GDK_BACKEND: 'x11' };
    execFile(comando.programa, comando.argumentos, { env }, (erro, saida) => {
      if (erro && erro.code !== CODIGO_CANCELADO) {
        resolver({ indisponivel: true });
        return;
      }

      const pasta = comBarras(saida.replace(/\r?\n$/, ''));
      resolver({ pasta: pasta || null });
    });
  });
}

module.exports = { escolherPasta, usarOutraJanela };
