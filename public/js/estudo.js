// Histórico de estudo: envia o tempo assistido e calcula dias e sequências.
import { ajuste } from './ajustes.js';
const DIA = 864e5;
// número do dia, para comparar datas sem se preocupar com horário
export const numero = dia => Date.parse(dia + 'T00:00:00Z') / DIA;
export const textoDia = n => new Date(n * DIA).toISOString().slice(0, 10);
export const hoje = () => {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DIA;
};

// falhar aqui não atrapalha a aula, então só avisa no console
export const somarEstudo = (chave, segundos) => fetch('/api/estudo', { method: 'POST',
  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chave, segundos }) })
  .then(() => dispatchEvent(new Event('estudou')))
  .catch(e => console.warn('Tempo de estudo não salvo', e));

// conta como dia de estudo: a meta de minutos (configurações) ou uma aula marcada como vista
const estudou = d => d.segundos >= ajuste('minutos') * 60 || d.vistas > 0;

export async function historico() {
  const r = await fetch('/api/estudo');
  const registros = r.ok ? await r.json() : [];
  const porDia = new Map(registros.map(d => [numero(d.dia), d]));
  const dias = registros.filter(estudou).map(d => numero(d.dia)).sort((a, b) => a - b);
  const marcados = new Set(dias), h = hoje();

  // quem ainda não estudou hoje não perde a sequência até o dia acabar
  let atual = 0;
  for (let n = marcados.has(h) ? h : h - 1; marcados.has(n); n--) atual++;
  let maior = 0, corrida = 0;
  dias.forEach((n, i) => { corrida = n - 1 === dias[i - 1] ? corrida + 1 : 1; maior = Math.max(maior, corrida); });

  return { porDia, dias, marcados, hoje: marcados.has(h), atual, maior, segundos: registros.reduce((s, d) => s + d.segundos, 0) };
}
