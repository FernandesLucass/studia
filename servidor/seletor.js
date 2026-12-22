// Abre a janela de "escolher pasta" do sistema operacional.
const { execFile } = require('child_process');
const COMANDOS = {
  linux: ['zenity', ['--file-selection', '--directory', '--title=Escolha a pasta do curso']],
  darwin: ['osascript', ['-e', 'POSIX path of (choose folder)']],
  win32: ['powershell', ['-NoProfile', '-STA', '-Command',
    "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Add-Type -AssemblyName System.Windows.Forms; $d=New-Object System.Windows.Forms.FolderBrowserDialog; if($d.ShowDialog() -eq 'OK'){$d.SelectedPath}"]]
};

const escolherPasta = () => new Promise(ok => {
  const comando = COMANDOS[process.platform];
  if (!comando) return ok({ indisponivel: true });
  const env = { ...process.env, GDK_BACKEND: 'x11' };
  execFile(...comando, { env }, (erro, saida) => {
    if (erro && erro.code !== 1) return ok({ indisponivel: true }); // código 1 = cancelado
    ok({ pasta: saida.replace(/\r?\n$/, '') || null });
  });
});
module.exports = { escolherPasta };