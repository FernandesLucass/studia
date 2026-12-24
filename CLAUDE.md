# Studia

Player local de cursos. Node.js (sem dependências), HTML, CSS e JavaScript puro, banco SQLite (`node:sqlite`).
Não usa React, TypeScript nem etapa de build.

- `server.js` e `servidor/`: servidor HTTP e banco, em CommonJS (`require`).
- `public/`: telas, em ES modules (`import` com a extensão `.js`).
- `public/js/`, separado por função do app:
  - `app.js`: começa tudo e escolhe a tela.
  - `base/`: dados e funções usadas por todas as telas.
  - `componentes/`: peças visuais usadas em mais de um lugar.
  - `aula/`, `curso/` e `config/`: partes do app que têm vários arquivos.
  - `telas/`: as outras telas.

## Estilo do código

Quem mantém o projeto está aprendendo a programar: o código deve ser fácil de ler, mesmo que fique mais longo.

- Nomes, comentários e textos em português. Nomes completos: `segundos` em vez de `s`, `curso` em vez de `c`.
- Uma instrução por linha e linhas de até 100 colunas.
- `function nome()` para funções com nome; arrow function só para callbacks curtos.
- Sempre chaves e quebra de linha em `if`, `for` e `while`.
- Sem ternário dentro de ternário e sem truques como `a && b()` no lugar de um `if`.
- Funções curtas, com uma tarefa cada. Linha em branco entre as etapas.
- SQL com várias colunas em várias linhas, com as palavras-chave em maiúsculas.
- Comentários explicam o porquê, não o óbvio.

## Cuidados

- `servidor/banco.js` abre o `studia.db` real assim que é carregado. Para testar, use uma cópia do projeto em outra pasta.
- `studia.db`, `capas/` e `cache/` são dados do usuário: não apagar nem editar.
