// O Windows separa as pastas com "\", e o Linux e o Mac com "/".
// O Studia usa sempre "/", no banco e nas telas. O Node aceita "/" nos três sistemas.
const path = require('path');

// "C:\Cursos\JS" vira "C:/Cursos/JS"; no Linux e no Mac nada muda
function comBarras(caminho) {
  return caminho.split(path.sep).join('/');
}

module.exports = { comBarras };
