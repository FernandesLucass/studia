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

// devolve { pasta } (null se a pessoa cancelou) ou { indisponivel: true }
function escolherPasta() {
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

module.exports = { escolherPasta };
