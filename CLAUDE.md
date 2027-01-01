# SenaFood

Projeto de **portfólio**: cardápio online de uma hamburgueria fictícia ("SenaFood Burgers") com pedidos para entrega + painel admin para gerenciar pedidos e cardápio.

## Como trabalhar com o usuário

- Responder **em português (BR)**.
- Atuar como **consultor técnico**: explicar o *porquê* das decisões, com trade-offs, e não só o *o quê*.
- O usuário **nunca tinha usado Node.js** e está aprendendo React/TypeScript. Explicar conceitos novos com analogias simples (já usamos a do restaurante para o event loop do Node).
- Código com **comentários didáticos em português** explicando conceitos (useState, useEffect, AnimatePresence...). Manter esse padrão.
- Instalar bibliotecas **só quando a tela que precisa delas for construída**, explicando para que servem.
- Animações: **simples e suaves, sem exagero** (150–250 ms, só opacidade e posição), respeitando `prefers-reduced-motion` (`MotionConfig reducedMotion="user"` em `main.tsx`).

## Estrutura (monorepo com npm workspaces)

```
apps/cliente/     site do cardápio (React + Vite)     → localhost:5173
apps/admin/       painel de gestão (React + Vite)      → localhost:5174
apps/api/         API Node (Hono), dados na memória    → localhost:3000
packages/ui/      componentes visuais compartilhados (Botao, Campo, tema.css)
packages/shared/  tipos e regras sem tela (tipos, schemas Zod, taxas, transições, criarClienteApi)
```

- `apps/` = coisas que rodam e são publicadas; `packages/` = peças importadas pelos apps.
- Os pacotes **não têm build**: o `exports` do package.json aponta direto para `src/index.ts`; o Vite (cliente/admin) e o tsx (api) compilam.
- Imports: `import { Botao } from '@senafood/ui'`, `import { formatarPreco } from '@senafood/shared'`.
- Só vai para `packages/` o que é genérico e usado por mais de um app. Telas inteiras ficam no app.

## Comandos (rodar na raiz)

```
npm run dev              # API + cliente + admin juntos (concurrently, um terminal)
npm run dev:api          # só a API (tsx watch: reinicia ao salvar)
npm run dev:cliente      # só o site do cliente
npm run dev:admin        # só o painel admin
npm run build            # todos: tsc (+ vite build nos sites) — usar para checar tipos
npm run lint --workspace=apps/cliente   # oxlint (também apps/admin, apps/api)
```

- Instalar dependência: `npm install <pacote> --workspace=apps/cliente` **dá erro interno do npm** ("reading 'location'"). Contorno: adicionar a dependência no `package.json` do app e rodar `npm install` na raiz.
- O Vite 8 recusa abrir um segundo servidor do mesmo app ("Found another Vite dev process"): se o usuário já estiver com o site aberto, `npm run dev` só sobe o que falta.

## Stack

- React 19, TypeScript 7, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`)
- Cliente: react-router 8 (`BrowserRouter`/`Routes`), lucide-react (ícones), zustand 5 (carrinho), motion 15 (`import { motion } from 'motion/react'`), React Hook Form + Zod
- Admin: react-router 8 (`NavLink`, `Navigate`), lucide-react, motion 15
- API: Hono 5 + `@hono/node-server` 2 (`serve`), `tsx` para rodar TypeScript direto no Node; Zod 4 (schemas no shared, mensagens em pt-BR via `z.config(z.locales.ptBR())`)
- Raiz: `concurrently` (para o `npm run dev`)
- Tempo real: **Server-Sent Events** (`streamSSE` de `hono/streaming` na API; `EventSource` do navegador via `ouvirCanal` no shared). No Node 26 o `EventSource` só existe com `--experimental-eventsource` (só importa para testes em Node; o navegador já tem).
- Planejado: Sonner (avisos), login no admin (adiado pelo usuário)
- Versões novas: antes de usar uma API de biblioteca, conferir os `.d.ts` em `node_modules` em vez de supor

## Convenções

- **Nomes em português** (componentes, funções, variáveis, arquivos): `CardProduto`, `buscarCardapio`, `precoCentavos`.
- **Dinheiro sempre em centavos (inteiro)**: R$ 27,50 = `2750`. Formatar só na tela com `formatarPreco()`.
- **Tema**: cores em `packages/ui/src/tema.css` (`@theme`: `marca`, `marca-escura`, `marca-clara`), importado pelo `index.css` de cada app. O `@source` nesse arquivo faz o Tailwind ler as classes de `packages/ui` — não remover.
- Tailwind 4: usar `bg-linear-to-*` (não `bg-gradient-to-*`).
- **Telas não acessam dados diretamente**: usam funções de `src/services/`, que chamam a API com `chamarApi` (`services/api.ts` de cada app = `criarClienteApi(VITE_API_URL ?? 'http://localhost:3000')`). Erros da API viram `ErroApi` com a mensagem em português que a API mandou (`status 0` = API desligada).
- Pastas dos sites: `components/`, `pages/`, `services/`, `hooks/`, `store/`. Pastas da API: `rotas/` (endereços), `dados/` (repositório em memória + cardápio), `regras/` (montar pedido, ViaCEP, `ErroDeNegocio`).
- API: `app.ts` descreve o app (CORS, rotas, `onError`); `servidor.ts` só liga na porta. Recusas de regra = `throw new ErroDeNegocio(msg, status)` (400 formato, 404, 409 transição, 422 regra) → `{ erro }` em JSON; bug inesperado → 500 genérico.
- Acessibilidade: `aria-label` em botões só com ícone, foco e Esc em diálogos, `role="alert"/"status"` em avisos.

## Regras de negócio (decididas)

- O **servidor recalcula** preços, total e frete; o front só exibe. O site envia só `{ cliente, itens: [{ produtoId, quantidade }] }` (`novoPedidoSchema`). Nunca confiar em valores vindos do navegador.
- O item do pedido **copia o preço** do produto no momento da compra. A API recusa produto inexistente ou `disponivel: false`; máximo 20 unidades por item.
- O **número do pedido** é dado por `salvarPedido` (como auto incremento), nunca antes — evita números repetidos em pedidos simultâneos.
- Status do pedido: `RECEBIDO → EM_PREPARO → SAIU_PARA_ENTREGA → ENTREGUE` (ou `CANCELADO`); a API valida as transições (PATCH `/pedidos/:id/status`, 409 se proibido). Avança ou **volta uma etapa** por vez (voltar = corrigir clique errado, inclusive de ENTREGUE; só pela gaveta de detalhes). CANCELADO é final. Regra em `transicaoPermitida` (`packages/shared/src/tipos.ts`).
- Cliente **sem conta** no MVP: nome, telefone e endereço vão no pedido.
- **Pedido mínimo R$ 20,00** (`PEDIDO_MINIMO_CENTAVOS` no shared, usado pelo site e pela API) e taxa "a partir de R$ 5,00".
- Frete: **taxa por bairro + cidade São Paulo** (`calcularTaxaEntrega(bairro, cidade)` em `packages/shared/src/entrega.ts`, tabela em `Map`). O site mostra uma **estimativa**; a API consulta o **ViaCEP por conta própria** e usa o bairro oficial do CEP (o campo bairro é editável). Se o ViaCEP cair, a API usa o bairro digitado (trade-off: não perder a venda). Fora da tabela → taxa padrão de demonstração R$ 12,90. Por distância (Nominatim + Haversine) fica para depois.
- Admin, página `/pedido/:id` e cardápio do cliente atualizam **na hora, sem recarregar**, por **SSE** (decidido 2026-12-21; antes era polling de 5 s, que o usuário achou lento: parecia precisar atualizar a página). SSE e não WebSocket: o aviso só vai da API para o navegador, é HTTP comum e o `EventSource` reconecta sozinho. Exige servidor sempre ligado (já exigido pelos dados em memória).
- **Aberto/Fechado é calculado** pelo horário (`HORARIO_FUNCIONAMENTO` em `packages/shared/src/funcionamento.ts`: ter a dom, 18h–23h, sempre no **fuso de São Paulo** via `Intl`), nunca fixo. No cliente: hook `useFuncionamento` (recalcula a cada 30 s) no cabeçalho e na capa ("Fechado · Abre hoje às 18h"). Ao mudar o horário, atualizar também `DESCRICAO_HORARIO`. Fora do horário o pedido **não é bloqueado** (decisão de demonstração, como a taxa padrão): o checkout só avisa. Bloquear de verdade = checar `situacaoFuncionamento()` também na API.
- Edição do cardápio (painel): nome (2–60), descrição (até 200), preço (R$ 1,00–R$ 500,00, `PRECO_MINIMO/MAXIMO_CENTAVOS`) e disponível; schema `alteracaoProdutoSchema` em `packages/shared/src/produto.ts`, todos os campos opcionais (manda só o que mudou). Preço digitado lido por `lerPreco("29,90") → 2990` (`dinheiro.ts`). Ainda NÃO dá para criar/excluir produto, trocar foto ou categoria. Reiniciar a API desfaz as edições.
- `GET /pedidos` e `PATCH /cardapio/produtos/:id` não têm autenticação (aceitável só com dados fictícios; login foi adiado).

## Imagens

- Fotos do Pexels via `fotoPexels(id, largura?, altura?)` em `packages/shared/src/imagens.ts` (pede ao Pexels a versão comprimida/recortada). Usado pelo cardápio da API e pela capa do cliente.
- `imagemUrl: null` mostra um ícone no lugar (`ImagemProduto`).
- Evitar fotos com **marca de outro restaurante** (a do Duplo Bacon, Pexels 11264609, tem "@30burgueria" no papel → trocar no futuro).
- O Pexels bloqueia acesso automatizado às páginas (403); só os links diretos `images.pexels.com/photos/<id>/pexels-photo-<id>.jpeg` funcionam. Se o padrão falhar, pedir ao usuário o "endereço da imagem".

## Hospedagem

- **Decidido em 2026-12-21: SEM banco de dados.** O usuário quer publicar e "nunca mais mexer"; planos gratuitos de banco/servidor hibernam ou mudam de regra.
- **Decidido em 2026-12-21:** os dois sites conversam por uma **API Node com os dados só na memória** (reiniciou = volta aos 8 pedidos de exemplo). "Não precisa salvar, é para demonstração."
- **Em aberto: como publicar online.** (a) API em memória num servidor **sempre ligado** (ex.: Render grátis: dorme após ~15 min, 1ª visita espera ~1 min, memória zera ao dormir, todos os visitantes compartilham os pedidos; avisar no site "ligando o servidor...") ou (b) modo demo sem servidor, com localStorage (cliente e admin no mesmo domínio). **Vercel serverless NÃO serve** para dados em memória (cada requisição pode cair numa cópia diferente).
- CORS: `ORIGENS_PERMITIDAS` (separadas por vírgula) na API; sem ela, só `localhost:5173` e `5174`. Sites usam `VITE_API_URL`.
- README explica os trade-offs. Repositório público; README com links da versão online e GIF.
- GitHub Pages + BrowserRouter exige `basename`/fallback (ou HashRouter) — resolver no deploy.

## Estado atual e próximos passos

Feito no cliente:
- Cardápio: capa (hero), cartões de info, vitrine "Mais pedidos", barra de categorias fixa, cards de produto, busca por nome/descrição (texto no endereço `/?busca=`, componente `CampoBusca` no cabeçalho ≥ sm e no topo do cardápio no celular). Dados vêm do store global `store/cardapio.ts`, mantido ao vivo pelo hook `useCardapioAoVivo` (chamado UMA vez no `App`: `GET /cardapio` a cada (re)conexão + canal `/cardapio/eventos`). O store também sincroniza o carrinho (`sincronizarComCardapio`/`atualizarProduto`: o carrinho guarda cópia do produto, então preço novo e "esgotado" precisam chegar nele). Item esgotado no carrinho: selo, "+" desabilitado, `AvisoEsgotados` e "Finalizar"/checkout bloqueados.
- Cabeçalho: logo, busca, status/tempo (≥ xl), botão da sacola com o subtotal.
- Carrinho em gaveta (celular) e coluna fixa (≥ lg) compartilhando o `ConteudoCarrinho`; salvo no localStorage; botão remover; aviso e bloqueio do pedido mínimo.
- Checkout (`/checkout`): React Hook Form + `zodResolver(dadosEntregaSchema)`, máscaras de telefone/CEP, ViaCEP preenche o endereço, estimativa da taxa (`services/entrega.ts` → `estimarTaxaEntrega`), pagamento na entrega (Pix/Cartão/Dinheiro + troco). Envia `POST /pedidos` e mostra a mensagem de erro da API.
- Acompanhamento (`/pedido/:id`): `GET /pedidos/:id` uma vez + canal `ouvirPedido` (SSE); se o canal for "encerrado" (API reiniciou e o pedido sumiu), busca de novo para descobrir se ainda existe; título muda para entregue/cancelado; linha do tempo some no cancelado; aviso "sem conexão".

Feito no admin (sem login por enquanto, decisão do usuário em 2026-12-21; abre direto em `/pedidos`):
- `MenuLateral` (barra no topo no celular, coluna fixa ≥ lg) com Pedidos e Cardápio.
- Quadro de pedidos (`QuadroPedidos`): canal `ouvirPedidos` (SSE): a cada (re)conexão busca a lista inteira com `GET /pedidos` (descarta e rebusca se chegou durante uma mudança de status, via `mudancasRef`), depois troca/insere só o pedido avisado, 4 colunas (Recebidos, Em preparo, Saiu para entrega, Finalizados), ativos do mais antigo ao mais novo, cartão com "há X min" (`useAgora`, alerta âmbar ≥ 30 min), botão de avançar e gaveta `DetalhePedido` (contato tel/WhatsApp, endereço, troco, itens, voltar etapa, cancelar com confirmação). Aviso "sem conexão com a API".
- Cardápio (`GerenciarCardapio`, 2026-12-21): mesmo padrão de canal do quadro (`ouvirCardapio` + `mudancasRef`), lista por categoria com `LinhaProduto` (miniatura, preço, interruptor `role="switch"` Disponível/Esgotado, lápis) e gaveta `EditarProduto` (useState simples, valida com o schema do shared, mostra erro da API sem fechar). `NumeroResumo` = quadrinho de número do topo, usado nas duas páginas.

Feito na API (`apps/api`):
- Rotas: `GET /`, `GET /cardapio`, `GET /cardapio/eventos` (SSE, evento `produto`), `PATCH /cardapio/produtos/:id` (`alteracaoProdutoSchema`, só os campos que mudaram), `GET /pedidos` (mais novo primeiro), `GET /pedidos/:id`, `POST /pedidos` (201), `PATCH /pedidos/:id/status`, e os canais SSE `GET /pedidos/eventos` (todas as mudanças, para o painel; registrada ANTES de `/:id`) e `GET /pedidos/:id/eventos` (só aquele pedido; envia o estado atual ao conectar; ping a cada 25 s). 404 em JSON para rota inexistente.
- `dados/avisos.ts` = "sinos" genéricos (`criarSino<T>()` → `sinoPedidos`, `sinoProdutos`, com `ouvir`/`tocar`); os repositórios tocam ao salvar/atualizar. `rotas/comum.ts` = `abrirCanal(c, { sino, evento, filtro?, inicial? })` (SSE; `onAbort` cancela a inscrição), `lerCorpo`, `idDoEndereco`.
- `dados/pedidos.ts` = repositório em memória (limite 200 pedidos); `dados/pedidosExemplo.ts` = 8 exemplos (#1001–#1008) recriados a cada vez que a API liga, com telefones claramente falsos `(11) 90000-000X` (o painel tem botões de ligar/WhatsApp; nunca usar números que pareçam reais); `dados/cardapio.ts` = cardápio (saiu do cliente).
- Testado com curl (2026-12-21): preço falso ignorado, bairro digitado errado ignorado (usa o do ViaCEP), troco descartado fora do dinheiro, mínimo, transição proibida, 404, JSON inválido, CORS.

README.md (raiz, 2026-12-21): escrito para recrutadores/devs — funcionalidades, diagrama mermaid, decisões técnicas com custos, como rodar, tabela da API, limitações. Autor preenchido (nome + GitHub). Faltam dois `<!-- TODO -->`: link online + GIF (depois do deploy) e o LinkedIn do usuário. **Ao mudar uma decisão ou rota, atualizar o README junto.**

Próximos: decidir a publicação online → preencher os TODOs do README (link, GIF, LinkedIn).

Pendências: a pasta `.github/modernize/` é de uma extensão do VS Code (vscjava.migrate-java-to-azure), não do projeto — já está no `.gitignore`. Tudo commitado e enviado para o GitHub (`origin/main`) em 2027-01-01.
