// Tela de configurações.
import { el, estado, enviar } from './util.js';
import { icone } from './icones.js';
import { ajuste, ajustar } from './ajustes.js';
import { temaEscolhido, escolherTema } from './tema.js';
import { apagarTudo } from './apagar-tudo.js';
import { botaoImportar } from './importar-copia.js';

const secao = (titulo, texto, ...filhos) => el('section', {}, el('h2', { textContent: titulo }),
  texto ? el('p', { textContent: texto }) : '', ...filhos);
const linha = (titulo, texto, controle, simbolo) => el('div', { className: 'ajuste' }, simbolo ? icone(simbolo) : '',
  el('div', { className: 'ajuste-texto' }, el('strong', { textContent: titulo }), texto ? el('small', {}, texto) : ''), controle);
const cartao = (...linhas) => el('div', { className: 'bloco ajustes' }, ...linhas);

// ---------- controles ----------
function chave(nome, rotulo, aoMudar) {
  const c = el('input', { type: 'checkbox', className: 'chave', checked: ajuste(nome), ariaLabel: rotulo,
    onchange: () => { ajustar(nome, c.checked); aoMudar?.(c.checked); } });
  c.setAttribute('role', 'switch');
  return c;
}
function deslizante(nome, rotulo, max, passo, escala, unidade) {
  const valor = el('output'), escrever = () => { valor.textContent = barra.value + unidade; };
  const barra = el('input', { type: 'range', min: 0, max, step: passo, ariaLabel: rotulo,
    oninput: () => { ajustar(nome, barra.value / escala); escrever(); } });
  barra.value = Math.round(ajuste(nome) * escala);
  escrever();
  return el('div', { className: 'deslizante' }, barra, valor);
}
function escolha(nome, rotulo, opcoes, unidade, aoMudar) {
  const atual = ajuste(nome);
  const s = el('select', { ariaLabel: rotulo, onchange: () => { ajustar(nome, +s.value); aoMudar?.(); } },
    ...[...new Set([...opcoes, atual])].sort((a, b) => a - b)
      .map(v => el('option', { value: v, textContent: String(v).replace('.', ',') + unidade })));
  s.value = atual;
  return s;
}

// ---------- aparência ----------
function aparencia() {
  const mini = tema => el('span', { className: 'mini ' + tema }, el('i'), el('i'), el('i'), el('i'), el('i'), el('i'));
  const opcoes = [['auto', 'Automático', 'Segue o sistema'], ['claro', 'Claro', 'Ambientes iluminados'], ['escuro', 'Escuro', 'Noite e foco']];
  const botoes = opcoes.map(([tema, nome, texto]) => {
    const b = el('button', { className: 'tema-opcao', onclick: () => escolherTema(tema) },
      el('span', { className: 'previa' }, ...(tema === 'auto' ? [mini('claro'), mini('escuro')] : [mini(tema)]), icone('certo')),
      el('strong', { textContent: nome }), el('small', { textContent: texto }));
    b.dataset.valor = tema;
    return b;
  });
  const marcar = () => botoes.forEach(b => b.setAttribute('aria-pressed', b.dataset.valor === temaEscolhido()));
  marcar();
  const bloco = el('div', { className: 'temas' }, ...botoes);
  addEventListener('tema', function ouvir() {
    if (bloco.isConnected) marcar(); else removeEventListener('tema', ouvir);
  });
  return secao('Aparência', 'O automático alterna entre claro e escuro junto com o seu computador.', bloco);
}

// ---------- reprodução e estudo ----------
function reproducao() {
  const pausa = linha('Pausa entre as lições', 'Um respiro antes da próxima', deslizante('pausa', 'Pausa entre as lições', 15, 1, 1, 's'));
  const mostrar = sim => pausa.classList.toggle('desligado', !sim);
  mostrar(ajuste('auto'));
  return secao('Reprodução', 'Vale para todas as aulas que você abrir.', cartao(
    linha('Passar para a próxima lição', 'Quando uma aula termina, a próxima começa sozinha', chave('auto', 'Passar para a próxima lição', mostrar)),
    pausa,
    linha('Continuar de onde parou', 'Os vídeos abrem no ponto em que você saiu', chave('retomar', 'Continuar de onde parou')),
    linha('Velocidade', 'Mudar a velocidade no vídeo também muda aqui', escolha('vel', 'Velocidade', [.5, .75, 1, 1.25, 1.5, 1.75, 2], 'x')),
    linha('Volume', '', deslizante('volume', 'Volume', 100, 5, 100, '%')),
    linha('Pular', 'Setas ← → do teclado e clique duplo nos lados do vídeo', escolha('pulo', 'Pular', [5, 10, 15, 30], 's'))));
}
const estudo = () => secao('Estudo', '', cartao(linha('Meta para contar o dia', 'Tempo de vídeo para o foguinho acender. Concluir uma aula também conta',
  escolha('minutos', 'Meta para contar o dia', [1, 5, 10, 15, 30, 60], ' min', () => dispatchEvent(new Event('estudou'))))));

// ---------- biblioteca ----------
function biblioteca(sobre) {
  const aulas = [...estado.cursos].flatMap(([c, l]) => l.map(k => [c, k])), fav = k => estado.progresso[k]?.fav;
  const pastas = new Set(aulas.map(([c, k]) => k.slice(0, k.lastIndexOf('/'))).filter(p => !estado.cursos.has(p)));
  const notas = el('strong', { textContent: '…' });
  fetch('/api/notas').then(r => r.json()).then(t => { notas.textContent = Object.values(t).flat().length; })
    .catch(e => { notas.textContent = '–'; console.warn('Sem anotações', e); });
  const total = (n, texto) => el('div', {}, n instanceof Node ? n : el('strong', { textContent: n.toLocaleString('pt-BR') }), el('small', { textContent: texto }));

  const caminho = el('span', { textContent: '…' });
  sobre.then(s => { caminho.textContent = s.banco; });
  const abrir = el('button', { textContent: 'Mostrar na pasta', onclick: () => enviar('/api/mostrar-banco', {}).catch(() => {}) });
  return secao('Biblioteca', '', cartao(
    el('div', { className: 'totais' }, total(estado.cursos.size, 'Cursos'), total(pastas.size, 'Pastas'), total(aulas.length, 'Lições'),
      total(notas, 'Anotações'), total([...estado.cursos.keys()].filter(fav).length, 'Cursos favoritos'),
      total(aulas.filter(([, k]) => fav(k)).length, 'Lições favoritas')),
    linha('Banco de dados', caminho, abrir, 'banco'),
    linha('Cópia de segurança', 'Guarda cursos, capas, progresso e anotações em um arquivo',
      el('div', { className: 'ajuste-botoes' }, botaoImportar(),
        el('a', { className: 'botao', href: '/api/copia', download: '', textContent: 'Baixar cópia' })), 'baixar')));
}

// ---------- sobre e apagar ----------
function sobreApp(sobre) {
  const nome = linha('Studia', 'A busca por atualizações chega junto com o instalador do app',
    el('button', { textContent: 'Procurar atualizações', disabled: true, title: 'Em breve' }), 'atualizar');
  sobre.then(s => { nome.querySelector('strong').textContent = 'Studia ' + s.versao; });
  return secao('Sobre', '', cartao(nome));
}
const apagar = () => secao('Apagar todos os dados', '', cartao(linha('Começar do zero', 'Remove todos os cursos, o progresso, as anotações e as configurações',
  el('button', { className: 'perigo-leve', textContent: 'Apagar…', onclick: apagarTudo }))),
  el('p', { className: 'nota-rodape', textContent: 'Seus vídeos e arquivos nunca são apagados, só o que o Studia sabe sobre eles.' }));

export function config(app) {
  const sobre = fetch('/api/sobre').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  sobre.catch(e => console.warn('Sem informações do app', e));
  const seguro = { then: f => { sobre.then(f, () => {}); } };
  app.replaceChildren(el('div', { className: 'inicio tela-config' },
    el('div', { className: 'topo' }, el('div', {}, el('h1', { textContent: 'Configurações' }),
      el('small', { textContent: 'Deixe o Studia do jeito que você estuda.' }))),
    aparencia(), reproducao(), estudo(), biblioteca(seguro), sobreApp(seguro), apagar()));
}
