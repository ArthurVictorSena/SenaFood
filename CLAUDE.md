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
apps/cliente/     site do cardápio (React + Vite)   → localhost:5173
apps/admin/       painel de gestão (React + Vite)    → localhost:5174 (ainda só tela provisória)
apps/api/         backend Node (AINDA NÃO CRIADO)
packages/ui/      componentes visuais compartilhados (Botao, tema.css)
packages/shared/  tipos e regras sem tela (Produto, Categoria, STATUS_PEDIDO, formatarPreco)
```

- `apps/` = coisas que rodam e são publicadas; `packages/` = peças importadas pelos apps.
- Os pacotes **não têm build**: o `exports` do package.json aponta direto para `src/index.ts`, e o Vite de cada app compila.
- Imports: `import { Botao } from '@senafood/ui'`, `import { formatarPreco } from '@senafood/shared'`.
- Só vai para `packages/` o que é genérico e usado por mais de um app. Telas inteiras ficam no app.

## Comandos (rodar na raiz)

```
npm run dev:cliente      # site do cliente
npm run dev:admin        # painel admin
npm run build            # build de todos (tsc -b + vite build) — usar para checar tipos
npm run lint --workspace=apps/cliente   # oxlint
```

Instalar dependência em um app: `npm install <pacote> --workspace=apps/cliente`.

## Stack

- React 19, TypeScript 7, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`)
- Cliente: react-router 8 (`BrowserRouter`/`Routes`), lucide-react (ícones), zustand 5 (carrinho), motion 15 (`import { motion } from 'motion/react'`)
- Planejado: Hono (API serverless na Vercel), Drizzle ORM + PostgreSQL (Docker local / Neon online), Zod (validação compartilhada), TanStack Query (busca de dados e polling no admin), React Hook Form, Sonner, JWT no admin
- Versões novas: antes de usar uma API de biblioteca, conferir os `.d.ts` em `node_modules` em vez de supor

## Convenções

- **Nomes em português** (componentes, funções, variáveis, arquivos): `CardProduto`, `buscarCardapio`, `precoCentavos`.
- **Dinheiro sempre em centavos (inteiro)**: R$ 27,50 = `2750`. Formatar só na tela com `formatarPreco()`.
- **Tema**: cores em `packages/ui/src/tema.css` (`@theme`: `marca`, `marca-escura`, `marca-clara`), importado pelo `index.css` de cada app. O `@source` nesse arquivo faz o Tailwind ler as classes de `packages/ui` — não remover.
- Tailwind 4: usar `bg-linear-to-*` (não `bg-gradient-to-*`).
- **Telas não acessam dados diretamente**: usam funções de `src/services/` (hoje retornam dados mock; viram `fetch` à API depois sem mudar as telas).
- Pastas do app: `components/`, `pages/`, `services/`, `hooks/`, `store/`.
- Acessibilidade: `aria-label` em botões só com ícone, foco e Esc em diálogos.

## Regras de negócio (decididas)

- O **servidor recalcula** preços, total e frete; o front só exibe. Nunca confiar em valores vindos do navegador.
- O item do pedido **copia o preço** do produto no momento da compra.
- Status do pedido: `RECEBIDO → EM_PREPARO → SAIU_PARA_ENTREGA → ENTREGUE` (ou `CANCELADO`); a API valida as transições.
- Cliente **sem conta** no MVP: nome, telefone e endereço vão no pedido.
- **Pedido mínimo R$ 20,00** e taxa "a partir de R$ 5,00" aparecem na tela → o checkout precisa respeitar.
- Frete: começar por **taxa por bairro** (CEP via ViaCEP → bairro → tabela de taxas); por distância (Nominatim + Haversine) fica para depois.
- Admin atualiza pedidos por **polling** (~5 s), não WebSocket (por causa do serverless).

## Imagens

- Fotos do Pexels via `fotoPexels(id, largura?, altura?)` em `apps/cliente/src/services/imagens.ts` (pede ao Pexels a versão comprimida/recortada).
- `imagemUrl: null` mostra um ícone no lugar (`ImagemProduto`).
- Evitar fotos com **marca de outro restaurante** (a do Duplo Bacon, Pexels 11264609, tem "@30burgueria" no papel → trocar no futuro).
- O Pexels bloqueia acesso automatizado às páginas (403); só os links diretos `images.pexels.com/photos/<id>/pexels-photo-<id>.jpeg` funcionam. Se o padrão falhar, pedir ao usuário o "endereço da imagem".

## Hospedagem (planejada)

- API Node → Vercel (serverless, não dorme). Sites → GitHub Pages ou Vercel (estáticos). Banco → Neon.
- `docker-compose.yml` com Postgres para rodar localmente (bônus técnico no README; não depender do recrutador rodar Docker).
- Repositório público; README com links da versão online, usuário demo do admin e GIF.
- GitHub Pages + BrowserRouter exige `basename`/fallback (ou HashRouter) — resolver no deploy.

## Estado atual e próximos passos

Feito no cliente:
- Cardápio: capa (hero), cartões de info, vitrine "Mais pedidos", barra de categorias fixa, cards de produto, busca por nome/descrição (texto no endereço `/?busca=`, componente `CampoBusca` no cabeçalho ≥ sm e no topo do cardápio no celular).
- Cabeçalho: logo, busca, status/tempo (≥ xl), botão da sacola com o subtotal.
- Carrinho em gaveta (celular) e coluna fixa (≥ lg) compartilhando o `ConteudoCarrinho`; salvo no localStorage; botão remover; aviso e bloqueio do pedido mínimo.
- Checkout (`/checkout`): React Hook Form + `zodResolver(dadosEntregaSchema)` (schema em `packages/shared/src/pedido.ts`), máscaras de telefone/CEP, ViaCEP preenche o endereço, taxa por bairro (`services/entrega.ts`; bairro fora da tabela → taxa padrão de demonstração R$ 12,90), pagamento na entrega (Pix/Cartão/Dinheiro + troco).
- Confirmação (`/pedido/:id`): linha do tempo do status + resumo. Pedidos mock salvos no localStorage (`senafood-pedidos`, ids a partir de 1001).
- `packages/ui` ganhou `Campo` (rótulo + input + erro); `packages/shared` ganhou `normalizarTexto`, máscaras, `ROTULOS_STATUS`, `ROTULOS_PAGAMENTO`, tipos `Pedido`/`ItemPedido`.

Próximos: criar `apps/api` (Hono) e trocar os mocks (`services/*.ts`) por `fetch` → painel admin (quadro de pedidos com polling, cadastro de produtos) → status do pedido atualizando sozinho na página `/pedido/:id`.

Pendências: o usuário não confirmou se "portfólio de banco" significa banco de dados; a pasta `.github/modernize/` é de uma extensão do VS Code (vscjava.migrate-java-to-azure), não do projeto — já está no `.gitignore`.
