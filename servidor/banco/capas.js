// Onde fica a imagem da capa de cada curso.
const path = require('path');
const { DADOS } = require('../pastas');
const { curso } = require('./cursos');

const CAPAS = path.join(DADOS, 'capas');

function capaPorId(cursoId) {
  return path.join(CAPAS, cursoId + '.jpg');
}

function arquivoCapa(caminhoDoCurso) {
  return capaPorId(curso(caminhoDoCurso).id);
}

module.exports = { CAPAS, capaPorId, arquivoCapa };
