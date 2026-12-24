// Histórico de estudo: envia o tempo assistido e calcula dias e sequências.
import { ajuste } from './ajustes.js';

const DIA_EM_MS = 24 * 60 * 60 * 1000;

// ---------- dias ----------

// número do dia, para comparar datas sem se preocupar com horário
export function numero(dia) {
  return Date.parse(dia + 'T00:00:00Z') / DIA_EM_MS;
}

// o contrário de "numero": devolve a data como "2025-01-31"
export function textoDia(numeroDoDia) {
  return new Date(numeroDoDia * DIA_EM_MS).toISOString().slice(0, 10);
}

// número do dia de hoje, pelo calendário do usuário
export function hoje() {
  const agora = new Date();
  return Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate()) / DIA_EM_MS;
}

// ---------- envio ----------

// falhar aqui não atrapalha a aula, então só avisa no console
export function somarEstudo(chave, segundos) {
  const opcoes = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chave, segundos }),
  };

  return fetch('/api/estudo', opcoes)
    .then(() => dispatchEvent(new Event('estudou')))
    .catch(erro => console.warn('Tempo de estudo não salvo', erro));
}

// ---------- histórico ----------

// conta como dia de estudo: a meta de minutos (configurações) ou uma aula marcada como vista
function estudou(registro) {
  const meta = ajuste('minutos') * 60;
  return registro.segundos >= meta || registro.vistas > 0;
}

// quantos dias seguidos o usuário estudou, até agora
function sequenciaAtual(marcados, diaDeHoje) {
  // quem ainda não estudou hoje não perde a sequência até o dia acabar
  let dia = marcados.has(diaDeHoje) ? diaDeHoje : diaDeHoje - 1;
  let sequencia = 0;

  while (marcados.has(dia)) {
    sequencia++;
    dia--;
  }
  return sequencia;
}

// "dias" precisa estar em ordem crescente
function maiorSequencia(dias) {
  let maior = 0;
  let sequencia = 0;

  dias.forEach((dia, posicao) => {
    const diaAnterior = dias[posicao - 1];
    const continuaSequencia = dia - 1 === diaAnterior;

    sequencia = continuaSequencia ? sequencia + 1 : 1;
    maior = Math.max(maior, sequencia);
  });
  return maior;
}

export async function historico() {
  const resposta = await fetch('/api/estudo');
  if (!resposta.ok) {
    throw new Error(resposta.status);
  }
  const registros = await resposta.json();

  const porDia = new Map(registros.map(registro => [numero(registro.dia), registro]));
  const dias = registros
    .filter(estudou)
    .map(registro => numero(registro.dia))
    .sort((diaA, diaB) => diaA - diaB);
  const marcados = new Set(dias);
  const diaDeHoje = hoje();

  return {
    porDia,
    dias,
    marcados,
    hoje: marcados.has(diaDeHoje),
    atual: sequenciaAtual(marcados, diaDeHoje),
    maior: maiorSequencia(dias),
    segundos: registros.reduce((soma, registro) => soma + registro.segundos, 0),
  };
}
