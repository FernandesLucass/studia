// Menu lateral: pastas e aulas, iguais às do disco.
import {
  el, estado, nomeDe, feitos, info, iniciada, salvar, compararNomes,
} from '../base/util.js';
import { icone, iconeDaAula, iconeDoOutro, pular } from '../componentes/icones.js';
import { aoSair } from '../base/saida.js';

// 4500 segundos viram "1h 15m"
function formatarTempo(segundos) {
  if (!segundos) {
    return '';
  }

  const minutos = Math.max(1, Math.round(segundos / 60));
  if (minutos < 60) {
    return `${minutos}m`;
  }
  return `${Math.floor(minutos / 60)}h ${minutos % 60}m`;
}

// quanto da aula já foi assistido, de 0 a 100
function porcentagemDaAula(aula) {
  if (aula?.visto) {
    return 100;
  }
  if (aula?.dur) {
    return aula.pos / aula.dur * 100;
  }
  return 0;
}

// Devolve o menu (nav), a função que atualiza as marcações dele (marcar) e a que diz quais
// pastas estão abertas (pastasAbertas).
// abertas: caminhos das pastas que já começam abertas
export function arvore(curso, lista, atual, abrir, abertas = []) {
  const outros = estado.outros.get(curso);
  const nav = el('nav');
  const pastas = new Map(); // caminho da pasta → elemento <details>
  const atualizacoes = []; // uma função para cada parte do menu que muda
  let tempos = {}; // duração de cada aula; chega depois, do servidor

  function marcar() {
    atualizacoes.forEach(atualizar => atualizar());
  }

  // " · 2h 10m", ou vazio enquanto as durações não chegam
  function textoDoTempo(aulas) {
    const segundos = aulas.reduce((soma, chave) => soma + (tempos[chave] || 0), 0);
    const total = formatarTempo(segundos);
    return total ? ` · ${total}` : '';
  }

  function criarResumo() {
    const circulo = el('span', { className: 'circulo' });
    const contagem = el('small');
    const textos = el('div', {},
      el('strong', { textContent: 'Conteúdo do Curso' }),
      contagem);

    atualizacoes.push(() => {
      const vistas = feitos(lista);
      const porcentagem = lista.length ? Math.floor(vistas / lista.length * 100) : 0;

      circulo.style.setProperty('--p', porcentagem);
      circulo.dataset.texto = porcentagem + '%';
      contagem.textContent = `${vistas} de ${lista.length} lições` + textoDoTempo(lista);
    });

    return el('div', { className: 'resumo-curso' },
      circulo,
      textos);
  }

  // já começou a ser vista, ou é a que está aberta agora
  function emCurso(chave) {
    return chave === atual || iniciada(chave);
  }

  function criarPasta(nome, caminho) {
    const aulasDaPasta = lista.filter(chave => chave.startsWith(caminho + '/'));
    const outrosDaPasta = outros.filter(arquivo => arquivo.startsWith(caminho + '/'));
    const resumo = el('small');
    const titulo = el('summary', {},
      icone('pasta'),
      icone('aberta'),
      el('span', { className: 'nome' }, nome, resumo));

    // já começa aberta se a aula atual está dentro dela
    const temAulaAtual = atual.startsWith(caminho + '/');
    const pasta = el('details', { open: temAulaAtual || abertas.includes(caminho) }, titulo);

    // só tem arquivos que não abrem: não há o que marcar como visto
    if (!aulasDaPasta.length) {
      resumo.textContent = `Nenhuma aula · arquivos: ${outrosDaPasta.length}`;
      return pasta;
    }

    atualizacoes.push(() => {
      const vistas = feitos(aulasDaPasta);
      const total = aulasDaPasta.length;
      const completa = vistas === total;

      resumo.textContent = `${vistas} de ${total}` + textoDoTempo(aulasDaPasta);
      pasta.classList.toggle('feito', completa);
      pasta.classList.toggle('em-curso', !completa && aulasDaPasta.some(emCurso));
    });
    return pasta;
  }

  // devolve o elemento onde o arquivo deve ficar, criando as pastas que faltarem
  function pastaDoArquivo(arquivo) {
    const nomes = arquivo.slice(curso.length + 1).split('/').slice(0, -1);
    let pai = nav;
    let caminho = curso;

    for (const nome of nomes) {
      caminho += '/' + nome;
      if (!pastas.has(caminho)) {
        const pasta = criarPasta(nome, caminho);
        pai.append(pasta);
        pastas.set(caminho, pasta);
      }
      pai = pastas.get(caminho);
    }
    return pai;
  }

  // inverte "visto" ou "fav" e anima o alvo quando a opção é ligada
  function alternar(evento, chave, campo, alvo) {
    evento.stopPropagation(); // não abre a aula

    const aula = info(chave);
    aula[campo] = !aula[campo];
    salvar(chave);
    marcar();
    if (estado.aoMudar) {
      estado.aoMudar();
    }

    if (aula[campo]) {
      pular(alvo);
    }
  }

  function criarAula(chave) {
    const anel = el('span', {
      className: 'anel',
      title: 'Marcar como visto',
      onclick: evento => alternar(evento, chave, 'visto', anel),
    });

    const tempo = el('span');
    const coracao = icone('coracao');
    const duracao = el('small', {
      className: 'duracao',
      title: 'Favoritar',
      onclick: evento => alternar(evento, chave, 'fav', coracao),
    }, tempo, coracao);

    function abrirAula() {
      atual = chave;
      abrir(chave);
    }

    const botao = el('button', { onclick: () => aoSair(abrirAula) },
      anel,
      iconeDaAula(chave),
      el('span', { className: 'nome', textContent: nomeDe(chave) }),
      duracao);
    botao.dataset.k = chave; // usado por irPara, em acoes.js

    atualizacoes.push(() => {
      const aula = estado.progresso[chave];
      const vista = Boolean(aula?.visto);

      anel.style.setProperty('--p', porcentagemDaAula(aula));
      anel.classList.toggle('ok', vista);
      tempo.textContent = formatarTempo(tempos[chave]);
      duracao.classList.toggle('fav', Boolean(aula?.fav));

      botao.classList.toggle('feito', vista);
      botao.classList.toggle('em-curso', !vista && emCurso(chave));
      botao.classList.toggle('atual', chave === atual);
    });
    return botao;
  }

  // aparece só para a pessoa saber que o arquivo existe
  function criarOutro(arquivo) {
    const linha = el('div', { className: 'nao-abre' },
      iconeDoOutro(arquivo),
      el('span', { className: 'nome', textContent: nomeDe(arquivo) }));
    linha.title = 'O Studia não abre este tipo de arquivo';
    return linha;
  }

  function pastasAbertas() {
    return [...pastas.keys()].filter(caminho => pastas.get(caminho).open);
  }

  nav.append(criarResumo());

  const aulas = new Set(lista);
  for (const arquivo of [...lista, ...outros].sort(compararNomes)) {
    const pai = pastaDoArquivo(arquivo);
    pai.append(aulas.has(arquivo) ? criarAula(arquivo) : criarOutro(arquivo));
  }

  fetch('/api/duracoes?p=' + encodeURIComponent(curso))
    .then(resposta => resposta.json())
    .then(duracoes => {
      tempos = duracoes;
      marcar();
    })
    .catch(erro => console.warn('Sem durações', erro));

  return { nav, marcar, pastasAbertas };
}
