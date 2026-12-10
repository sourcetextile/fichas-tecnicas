# Fichas Técnicas — Sourcetextile

## Identidade visual (regra permanente)

**Bege institucional da Sourcetextile**

| Referência | Valor |
|---|---|
| Pantone | 14-1014 TCX |
| RGB | 203, 191, 162 |
| HEX | `#CBBFA2` |

- É a cor do fundo principal de toda a aplicação (todas as secções).
- Define-se **num único sítio**: a variável `--brand-bege` em `:root` de `css/styles.css`, e o fundo usa-a através de `--bg`. Nenhum outro ficheiro (CSS, JS, HTML) repete o valor: usa-se `var(--bg)` ou `var(--brand-bege)`.
- Os blocos de conteúdo continuam brancos (`--card`), e os tons complementares continuam mais claros que o bege (`--field-bg`, `--chip-bg`, `--panel-bg`, barra lateral).
- Contraste: o texto sobre o bege tem de cumprir pelo menos 4,5:1. `--ink` (#1A1A1A) e `--muted` (#4F463C, 5,1:1 sobre o bege) cumprem. Não usar cinzentos mais claros que `--muted` diretamente sobre o fundo.
- A folha de impressão (fichas de decoração) tem fundo branco e não usa esta cor de fundo.

## Design C3 «Industrial equilibrado» (desde 10/12/2026)

- Camada própria em `css/c3.css`, carregada por último em `template.hosted.html`. Não altera JS nem os outros CSS: só sobrepõe aparência.
- Tudo fica dentro de `@media screen` (fora disso só os `@font-face`), por isso **a impressão não muda**. A folha de impressão (`#decoPrintScreen`) tem estilos próprios (Calibri, `--src-*`) e as regras genéricas de tabela excluem-na com `:not(:where(#decoPrintScreen *))`.
- Fundo de trabalho `#EAE4D7` (`--c3-bg`, derivado do bege); o bege institucional fica no item ativo do menu, no botão «Voltar ao Portal» e nos destaques, sempre via `var(--brand-bege)` — o valor continua definido só em `css/styles.css`.
- Letra «ST Helvetica Neue» só por `local()` (nenhum ficheiro de fonte alojado nem pedido externo); alternativa Segoe UI. O texto gerado das fichas mantém Calibri.
- Menu escuro (268 px, 76 px recolhido) feito em CSS sobre as classes de `js/menu-lateral.js`; abaixo de 1100 px mantém a gaveta do JS.
- Nunca escrever a etiqueta de fecho de style dentro de `css/c3.css` (é embutido num `<style>` pelo build).
- Regressão: `node build-hosted.js` e depois `node testes/c3_build_identico.js <index.html anterior>` — prova que o build sem o bloco C3 é byte a byte igual à referência e verifica as regras acima.
- Reverter: retirar a linha `<link ... app/css/c3.css>` do template e voltar a publicar, ou `git revert`. Backup da versão anterior fora do repo em `c3-implementacao/fichas/antes-c3-2026-12-10/` (com `REVERTER.txt`).

## Publicar

`node build-hosted.js` gera `dist-hosted/index.html`. Copia-se para `docs/index.html` (GitHub Pages), faz-se commit e `git push origin main`. Antes do push: `git pull --rebase origin main`.
