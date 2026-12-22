# gabrielmaciel.dev

Portfólio pessoal do Gabriel Maciel. Site estático feito com Astro, three.js, GSAP e cannon-es, em português e inglês, com tema claro e escuro.

## O que tem

- **Cidade** (`src/components/Cidade.astro` e `src/cidade/`): a home inteira acontece numa Belo Horizonte em 3D, desenhada por código. O globo de partículas se forma, a câmera mergulha em BH e a rolagem conduz o passeio: o quarto (Sobre), a avenida com uma loja por empresa (Trajetória), o quarteirão com uma loja por projeto (Projetos), a obra (Ferramentas), a banca (Lendo) e o orelhão no mirante (Contato). O tema escuro é noite e o claro é dia.
- **Globo** (`src/scripts/world.ts`): partículas em WebGL com shader próprio, só com os continentes e Belo Horizonte marcada. Na home imersiva ele faz a abertura; no formato simples continua como fundo e vira terreno e galáxia ao rolar. Os pontos saem de `scripts/gerar-globo.mjs`.
- **Oficina do FlowForge** (`src/components/Viagem.astro` e `src/viagem/`, na página do projeto): a câmera segue um pedido por dentro do sistema, desenhado como uma forja. A prensa é a API, o arquivo e a estante são o PostgreSQL e a outbox, a esteira é o RabbitMQ e as bigornas são os workers. No fim dá para derrubar a fila, repetir o pedido e travar um worker. É uma simulação no navegador (`simulacao.ts`, com testes) das regras reais do projeto, com o tempo acelerado.
- **Cabeçalho** flutuante com o horário de Belo Horizonte ao vivo.
- **Terminal escondido**: a tecla ` ou Ctrl+K abre um terminal com `help`, `neofetch`, `projetos`, `livros`, `contato`, `tema`, `idioma` e outros (`src/scripts/terminal.ts`). No celular abre pelo link do rodapé.
- **Sobre, trajetória, projetos em destaque e contato.**
- **Ferramentas**: blocos 3D com física (cannon-es) que caem e podem ser arremessados.
- **Projetos** (`/projetos/`, `/en/projects/`): lista com filtro e uma página por projeto. FlowForge, Conta Aberta e ZapBebidas têm "Em números" (contado nos repositórios, `stats` em `src/data/projects.ts`) e diagrama de arquitetura (`src/data/diagrams.ts`). A página do FlowForge tem a oficina em 3D.
- **Livros** (`/livros/`, `/en/books/`): lista com filtro por situação.

## Onde mexer no conteúdo

| O quê | Arquivo |
|---|---|
| Projetos (textos, stack, links, imagens) | `src/data/projects.ts` |
| Trajetória, formação e ferramentas | `src/data/profile.ts` |
| Livros | `src/data/books.ts` |
| Textos fixos de navegação e rodapé | `src/i18n/ui.ts` |
| Textos do hero | `src/components/Hero.astro` |
| Câmera da cidade: uma rota para o computador e outra para a tela em pé | `src/cidade/rota.ts` |
| Celular em pé: troca de textos, "Ver mais" e pontos de descanso | `src/scripts/palco.ts` e o bloco `max-aspect-ratio: 9/10` de `src/components/Cidade.astro` |
| Voo entre dois lugares com a tela em pé (a câmera entra numa tela e sai no lugar seguinte) | `src/cidade/voo.ts` |
| Tempo do voo e nitidez conforme o aparelho | `src/cidade/ritmo.ts` |
| Lojas dos projetos | `src/cidade/quarteirao.ts` |
| Quarto, avenida, obra, banca e orelhão | `src/cidade/quarto.ts`, `avenida.ts` e `fim.ts` |
| Letreiros e etiquetas da cidade | `src/components/Cidade.astro` |
| Textos da oficina do FlowForge | `src/components/Viagem.astro` |
| Ritmo da oficina (trechos, legendas) | `src/viagem/roteiro.ts` |
| Cores e tipografia | `src/styles/global.css` |

Todo texto tem versão `pt` e `en`.

### Como a página conduz a câmera

Cada seção diz em que parada a câmera deve estar com `data-marco="parada@posição"`: `flow1@0` é "a câmera chega em `flow1` quando o alto da seção encosta no alto da janela", `flow2@fim` é "quando o pé da seção encosta no pé da janela". As paradas ficam em `src/cidade/rota.ts`.

Com a tela em pé (`max-aspect-ratio: 9/10`) a página é outra: a cena ocupa a tela inteira e o texto, curto, fica embaixo, sobre um degradê. A rolagem descansa num ponto exato por `.parada` e só escolhe o lugar; quem leva a câmera é o relógio, num voo de cerca de 1,3 s. As cenas ficam em `PARADAS_EM_PE`, e a posição depois do `@` não vale ali. Quando a cena tem `porta`, a câmera atravessa um objeto do lugar atual (o monitor do quarto, a lente, a boca da forja) que já mostra o lugar seguinte. Durante o voo o `<html>` leva a classe `voando`, que esconde o texto. O que só aparece nesse formato leva a classe `so-em-pe`, e o que some nele, `longo`.

Para um projeto novo entrar em destaque na home, ele precisa de uma loja em `quarteirao.ts`, duas paradas em `PARADAS` e uma cena em `PARADAS_EM_PE` (`rota.ts`), e uma linha em `PARADA_DA_LOJA` (`src/views/HomeView.astro`). Sem isso ele aparece na página, mas a câmera passa direto.

## Rodar

```bash
npm install
npm run dev      # http://localhost:4321
npm test         # trajeto da câmera, simulação e roteiro da oficina
npm run build    # gera a pasta dist/
npm run preview  # serve a dist/
```

## Publicação

O site fica no GitHub Pages, de graça. Todo push na `main` roda o workflow `.github/workflows/deploy.yml`, que gera o build e publica.

O domínio `gabrielmaciel.dev` é da Hostinger e só aponta para o GitHub Pages. O arquivo `public/CNAME` diz ao GitHub qual é o domínio. Na zona DNS da Hostinger ficam:

| Tipo | Nome | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | gabxw.github.io |

O certificado HTTPS é emitido pelo próprio GitHub depois que o DNS propaga.

## Acessibilidade e desempenho

- As cenas 3D carregam depois do conteúdo e param quando saem da tela ou a aba fica oculta.
- A home imersiva só liga com WebGL2, movimento liberado, sem economia de dados e com mais de 2 núcleos (classe `imersivo` no `<html>`). Nos outros casos, ou se a cidade falhar ao carregar, a home aparece no formato simples, com as imagens dos projetos.
- Com "reduzir movimento" ligado no sistema, não há animação de entrada nem eventos automáticos, e a oficina do FlowForge vira uma vista parada com os mesmos controles.
- A cidade e a oficina baixam a própria resolução se o aparelho não acompanhar. Na cidade isso só acontece quando baixar ajuda: se o gargalo é o processador, a imagem continua nítida.
- O botão de pausa no registro da oficina para todo o movimento automático dela.
