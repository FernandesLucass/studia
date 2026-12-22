// Menu lateral: pastas e aulas, iguais às do disco.
import { el, estado, nomeDe, feitos, tipo, info, salvar } from './util.js';
import { icone, pular } from './icones.js';

const formatar = s => {
  if (!s) return '';
  const min = Math.max(1, Math.round(s / 60));
  return min < 60 ? `${min}m` : `${Math.floor(min / 60)}h ${min % 60}m`;
};

export function arvore(curso, lista, atual, abrir) {
  const nav = el('nav'), pastas = new Map(), atualizar = [];
  let tempos = {};
  const marcar = () => atualizar.forEach(f => f());

  const circulo = el('span', { className: 'circulo' }), contagem = el('small');
  nav.append(el('div', { className: 'resumo-curso' }, circulo,
    el('div', {}, el('strong', { textContent: 'Conteúdo do Curso' }), contagem)));
  atualizar.push(() => {
    const pct = lista.length ? Math.floor(feitos(lista) / lista.length * 100) : 0;
    circulo.style.setProperty('--p', pct);
    circulo.dataset.texto = pct + '%';
    const total = formatar(lista.reduce((soma, a) => soma + (tempos[a] || 0), 0));
    contagem.textContent = `${feitos(lista)} de ${lista.length} lições` + (total ? ` · ${total}` : '');
  });

  for (const k of lista) {
    let pai = nav, caminho = curso;
    for (const nome of k.slice(curso.length + 1).split('/').slice(0, -1)) {
      caminho += '/' + nome;
      if (!pastas.has(caminho)) {
        const resumo = el('small');
        const d = el('details', { open: atual.startsWith(caminho + '/') },
          el('summary', {}, icone('pasta'), icone('aberta'), el('span', { className: 'nome' }, nome, resumo)));
        const dele = lista.filter(a => a.startsWith(caminho + '/'));
        atualizar.push(() => {
          const total = formatar(dele.reduce((soma, a) => soma + (tempos[a] || 0), 0));
          resumo.textContent = `${feitos(dele)} de ${dele.length}` + (total ? ` · ${total}` : '');
          d.classList.toggle('feito', feitos(dele) === dele.length);
        });
        pai.append(d); pastas.set(caminho, d);
      }
      pai = pastas.get(caminho);
    }
        const alternar = campo => e => {
      e.stopPropagation(); // não abre a aula
      const d = info(k);
      d[campo] = !d[campo];
      salvar(k); marcar(); estado.aoMudar?.();
        if (d[campo]) pular(campo === 'fav' ? e.currentTarget.querySelector('.coracao') : e.currentTarget);
    };
    const anel = el('span', { className: 'anel', title: 'Marcar como visto', onclick: alternar('visto') });
    const tempo = el('span');
    const duracao = el('small', { className: 'duracao', title: 'Favoritar', onclick: alternar('fav') }, tempo, icone('coracao'));
    const tag = tipo(k)[1];
    const b = el('button', { onclick: () => { atual = k; abrir(k); } },
      anel, icone(tag === 'iframe' ? 'pdf' : tag === 'img' ? 'imagem' : 'video'),
      el('span', { className: 'nome', textContent: nomeDe(k) }), duracao);
    atualizar.push(() => {
      const d = estado.progresso[k];
      anel.style.setProperty('--p', d?.visto ? 100 : d?.dur ? d.pos / d.dur * 100 : 0);
      tempo.textContent = formatar(tempos[k]);
      anel.classList.toggle('ok', !!d?.visto);
      duracao.classList.toggle('fav', !!d?.fav);
      b.className = (d?.visto ? 'feito ' : '') + (k === atual ? 'atual' : '');
    });
    b.dataset.k = k; pai.append(b);
  }

  fetch('/api/duracoes?p=' + encodeURIComponent(curso))
    .then(r => r.json()).then(t => { tempos = t; marcar(); })
    .catch(e => console.warn('Sem durações', e));
  return { nav, marcar };
}