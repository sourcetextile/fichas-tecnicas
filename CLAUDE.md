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

## Publicar

`node build-hosted.js` gera `dist-hosted/index.html`. Copia-se para `docs/index.html` (GitHub Pages), faz-se commit e `git push origin main`. Antes do push: `git pull --rebase origin main`.
