// Preferências do usuário, guardadas no navegador.
const PADRAO = {
  auto: true,
  pausa: 5,
  retomar: true,
  vel: 1,
  volume: 1,
  pulo: 10,
  minutos: 1,
};

export function ajuste(nome) {
  try {
    return JSON.parse(localStorage[nome]) ?? PADRAO[nome];
  } catch {
    return PADRAO[nome]; // ainda não foi escolhido
  }
}

export function ajustar(nome, valor) {
  localStorage[nome] = JSON.stringify(valor);
}
