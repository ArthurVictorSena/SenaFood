# SenaFood Burgers 🍔

Cardápio online de uma hamburgueria fictícia, com pedido para entrega, acompanhamento do pedido em tempo real e um painel para o restaurante gerenciar os pedidos e o cardápio.

São três aplicações que conversam entre si: o **site do cliente**, o **painel do restaurante** e uma **API em Node.js**. Elas ficam num monorepo em TypeScript e compartilham as mesmas regras de negócio.

<!-- TODO: link da versão online e GIF da demonstração -->

---

## Sobre o projeto

Criei este projeto para o meu **portfólio**. Escolhi um cardápio online porque é uma ideia simples de entender, mas com problemas reais para resolver: preço, taxa de entrega, status do pedido e duas telas que precisam estar sempre em sincronia.

Ele também serviu para eu continuar testando o **vibe coding**, que é desenvolver em conversa com uma IA. Conto como foi em [Uso de IA no desenvolvimento](#uso-de-ia-no-desenvolvimento).

Algumas decisões que tomei pelo caminho:

- **Sem banco de dados**, para o projeto ficar no ar sem manutenção
- **Atualização em tempo real (SSE)**, porque a primeira versão, que consultava a API a cada 5 segundos, parecia lenta
- **Painel sem login por enquanto**, já que todos os dados são fictícios
- **Pedidos liberados fora do horário**, para quem estiver avaliando conseguir testar a qualquer hora

Os motivos e os custos das escolhas técnicas estão em [Decisões técnicas](#decisões-técnicas).

---

## O que dá para fazer

**Site do cliente**
- Navegar pelo cardápio por categoria e buscar produtos por nome ou descrição
- Montar o carrinho, que fica salvo no navegador e respeita o pedido mínimo
- Finalizar o pedido: o endereço é preenchido sozinho pelo CEP, a taxa de entrega é estimada pelo bairro e o pagamento é na entrega (Pix, cartão ou dinheiro com troco)
- Acompanhar o pedido numa linha do tempo que **se atualiza sozinha**, sem recarregar a página
- Ver se o restaurante está aberto, calculado pelo horário de funcionamento

**Painel do restaurante**
- Quadro com uma coluna por etapa: Recebidos → Em preparo → Saiu para entrega → Finalizados
- Pedidos novos aparecem **na hora**, sem recarregar
- Avançar o pedido de etapa com um clique, voltar uma etapa para corrigir um clique errado, ou cancelar com confirmação
- Ver os detalhes do pedido (endereço, troco, observações) e falar com o cliente por telefone ou WhatsApp
- Pedidos esperando há mais de 30 minutos ganham destaque
- Cardápio: pausar um produto que acabou e editar nome, descrição e preço. O site do cliente **muda na hora** (o produto aparece como "Esgotado", o preço novo aparece até dentro do carrinho)

---

## Como os dois sites conversam

```mermaid
flowchart LR
    C[Site do cliente] -- "POST /pedidos" --> A[(API Node<br/>dados na memória)]
    P[Painel] -- "PATCH /pedidos/:id/status<br/>PATCH /cardapio/produtos/:id" --> A
    A -. "aviso na hora (SSE)" .-> C
    A -. "aviso na hora (SSE)" .-> P
```

1. O cliente finaliza a compra e o site envia **só o que foi escolhido**: produtos, quantidades e dados de entrega.
2. A API valida os dados, calcula os valores, guarda o pedido e **avisa o painel na hora**.
3. O restaurante muda o status no painel; a API valida a mudança e **avisa a página do cliente**, que atualiza a linha do tempo.
4. Se o restaurante pausa um produto ou muda um preço, a API avisa **todos os visitantes** do site, que veem o cardápio e o carrinho atualizados.

Os avisos usam **Server-Sent Events (SSE)**: a página abre uma conexão com a API e a deixa aberta, e a API escreve nela sempre que algo muda. Se a conexão cair, o navegador reconecta sozinho e a página busca o estado atual, para não perder nada.

---

## Decisões técnicas

Cada decisão abaixo tem um motivo e um custo. Os dois estão registrados.

### O servidor recalcula tudo
O navegador envia apenas os **IDs dos produtos e as quantidades**. Preço, subtotal, taxa de entrega e total são calculados pela API, com os preços dela. Se o site mandasse o preço, qualquer pessoa poderia editar a requisição e pagar R$ 0,01 num hambúrguer. Cada item do pedido **copia o preço do momento da compra**, então uma mudança de preço amanhã não altera os pedidos de hoje.

### Taxa de entrega pelo CEP oficial
O campo "bairro" do formulário é editável. Por isso, a API **consulta o ViaCEP por conta própria** e calcula a taxa pelo bairro oficial do CEP, conferindo também a cidade ("Bela Vista" existe em várias cidades). O site mostra uma estimativa enquanto a pessoa preenche; o valor que vale é o da API.

> **Custo:** se o ViaCEP estiver fora do ar, a API usa o bairro digitado em vez de recusar o pedido. Perder uma venda por falha de um serviço de terceiros seria pior do que, raramente, cobrar a taxa de um bairro digitado errado.

### O carrinho acompanha o cardápio ao vivo
O carrinho fica salvo no navegador com uma **cópia** de cada produto. Se o preço mudasse no painel e o carrinho não soubesse, o cliente veria um valor e a API cobraria outro. Por isso o site escuta as mudanças do cardápio e **troca a cópia velha pela atual**, inclusive num carrinho salvo há dias. Um item que esgota depois de entrar no carrinho fica marcado e bloqueia o "Finalizar" até ser removido, em vez de o pedido ser recusado só no envio.

### Uma regra, escrita uma vez, valendo nos dois lados
O pacote `packages/shared` guarda as regras que o site e a API precisam conhecer igual: os schemas de validação (Zod), a tabela de taxas, o pedido mínimo, o horário de funcionamento e as transições de status. O formulário do checkout e a rota `POST /pedidos` usam **o mesmo schema**, então o site mostra o erro enquanto a pessoa digita e a API recusa o mesmo erro se alguém tentar burlar a tela.

### Status do pedido com transições validadas
O pedido anda **uma etapa por vez** e também pode **voltar uma etapa**, para corrigir um clique errado. Não dá para pular de "Recebido" para "Entregue". "Cancelado" é final. O painel usa a regra para mostrar os botões certos, e a API usa **a mesma regra** para recusar mudanças inválidas (`409 Conflict`).

### Tempo real com SSE, e não polling nem WebSocket
A primeira versão usava **polling**: a página perguntava à API a cada 5 segundos. Funcionava, mas havia atraso, e a página parava de perguntar quando a aba ficava em segundo plano. Com SSE:
- **nenhuma requisição** é feita enquanto nada muda; com polling, 1.000 páginas abertas geravam cerca de 200 requisições por segundo, o tempo todo;
- o aviso só vai da API para o navegador, então não é preciso a via de mão dupla do **WebSocket**. O SSE é HTTP comum e o navegador **reconecta sozinho**.

> **Custo:** exige um servidor sempre ligado (não funciona em serverless). Com mais de uma instância da API, os avisos precisariam de um pub/sub compartilhado (Redis ou `LISTEN/NOTIFY` do PostgreSQL).

### Sem banco de dados, de propósito
Os pedidos ficam **na memória da API**. Ao reiniciar, ela volta com 8 pedidos de exemplo, para o painel nunca abrir vazio numa demonstração. A escolha foi feita para o projeto continuar no ar sem manutenção: planos gratuitos de banco de dados costumam hibernar, pausar ou mudar de regra. O acesso aos dados fica isolado num **repositório** (`apps/api/src/dados/pedidos.ts`), então trocar a memória por um banco é mudar esse arquivo, e as rotas continuam iguais.

### O número do pedido é dado na hora de salvar
O número sequencial (#1009, #1010…) é definido **no mesmo instante em que o pedido é guardado**, como o auto incremento de um banco de dados. Se fosse escolhido antes, durante a espera pelo ViaCEP, dois pedidos simultâneos poderiam receber o mesmo número.

### Horário de funcionamento no fuso de São Paulo
"Aberto" ou "Fechado" é **calculado** pelo horário (terça a domingo, das 18h às 23h), sempre na hora de **São Paulo**. Assim, quem abrir o site de outro país vê a informação correta. O selo muda sozinho às 18h e às 23h.

> **Decisão de demonstração:** fora do horário, o site avisa mas **não bloqueia** o pedido, para quem estiver avaliando o projeto às 10h da manhã conseguir testar. O mesmo critério vale para CEPs fora da área de entrega, que pagam uma taxa padrão de demonstração.

### Dinheiro em centavos
Todos os valores são **inteiros em centavos** (R$ 27,50 = `2750`) e só viram texto na tela. Isso evita os erros de arredondamento de números decimais (`0.1 + 0.2 !== 0.3`).

---

## Tecnologias

| Onde | O quê |
|---|---|
| Sites | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Motion (animações), Lucide (ícones) |
| Site do cliente | Zustand (carrinho), React Hook Form + Zod (formulário) |
| API | Node.js, Hono, Zod, Server-Sent Events |
| Monorepo | npm workspaces, oxlint, concurrently |
| Serviços externos | ViaCEP (endereço pelo CEP), Pexels (fotos) |

---

## Estrutura do repositório

```
apps/
  cliente/    site do cardápio                  → localhost:5173
  admin/      painel do restaurante             → localhost:5174
  api/        API Node (Hono), dados na memória → localhost:3000
packages/
  shared/     regras e tipos usados pelos três (schemas, taxas, status, horário)
  ui/         componentes visuais compartilhados (botão, campo, tema)
```

`apps/` são as aplicações que rodam; `packages/` são as peças que elas importam. As telas nunca acessam dados diretamente: chamam funções de `services/`, que conversam com a API.

Dois arquivos da raiz estão no repositório de propósito:

- **[`.gitignore`](.gitignore):** quem clona o projeto recebe as mesmas regras e não envia sem querer o `node_modules/`, o `dist/` ou um `.env` com senhas.
- **[`CLAUDE.md`](CLAUDE.md):** reúne as convenções, as regras de negócio e as decisões do projeto, e mostra como o contexto foi passado para a IA (ver [Uso de IA no desenvolvimento](#uso-de-ia-no-desenvolvimento)).

---

## Como rodar localmente

Pré-requisito: [Node.js](https://nodejs.org/) 22 ou mais recente.

```bash
npm install
npm run dev
```

O `npm run dev` liga a API, o site e o painel juntos, no mesmo terminal. Depois abra:

- Site do cliente: http://localhost:5173
- Painel do restaurante: http://localhost:5174

Para ver a conversa acontecendo, deixe as duas páginas abertas lado a lado: faça um pedido no site e avance o status no painel.

Outros comandos:

```bash
npm run dev:api        # só a API
npm run dev:cliente    # só o site
npm run dev:admin      # só o painel
npm run build          # compila tudo e confere os tipos
```

---

## API

| Método | Rota | Para quê |
|---|---|---|
| `GET` | `/cardapio` | Categorias e produtos |
| `PATCH` | `/cardapio/produtos/:id` | Edita um produto. Recebe só o que mudou: `{ nome?, descricao?, precoCentavos?, disponivel? }` |
| `GET` | `/cardapio/eventos` | Canal SSE com cada produto editado (site do cliente e painel) |
| `POST` | `/pedidos` | Cria um pedido (`201`). Recebe `{ cliente, itens: [{ produtoId, quantidade }] }` |
| `GET` | `/pedidos` | Todos os pedidos, do mais novo ao mais antigo |
| `GET` | `/pedidos/:id` | Um pedido |
| `PATCH` | `/pedidos/:id/status` | Muda o status. Recebe `{ status }` |
| `GET` | `/pedidos/eventos` | Canal SSE com todas as mudanças (painel) |
| `GET` | `/pedidos/:id/eventos` | Canal SSE com as mudanças de um pedido (página do cliente) |

Os erros voltam em JSON, com uma mensagem em português pronta para mostrar na tela, por exemplo `{ "erro": "O pedido mínimo é de R$ 20,00 (sem a taxa de entrega)." }`:

| Status | Quando |
|---|---|
| `400` | Formato inválido (os detalhes vêm campo por campo) |
| `404` | Pedido, produto ou rota que não existe |
| `409` | Mudança de status não permitida |
| `422` | Regra de negócio: abaixo do mínimo, produto esgotado, CEP inexistente |

---

## Limitações conhecidas e próximos passos

- **Sem login no painel:** qualquer pessoa com o endereço da API consegue ler os pedidos e editar o cardápio. Com dados fictícios isso é aceitável; com dados reais, as rotas do painel precisariam de autenticação.
- **Dados na memória:** reiniciar a API apaga os pedidos novos e desfaz as edições do cardápio, e todos os visitantes compartilham os mesmos dados.
- **Uma instância só:** os avisos em tempo real dependem de a API rodar num único processo (ver a decisão sobre SSE).
- **Próximos passos:** publicar a versão online.

---

## Uso de IA no desenvolvimento

O projeto foi desenvolvido com o **[Claude Code](https://claude.com/claude-code)** (Anthropic), usado como par de programação e consultor técnico.

**Papel da IA**
- Escrever e revisar código, sempre com comentários em português explicando os conceitos usados (estado no React, efeitos, canais SSE…)
- Apresentar alternativas com **prós e contras** antes de cada decisão: polling × SSE × WebSocket, banco de dados × memória, lugares possíveis para hospedar
- Conferir a documentação das bibliotecas, que estão em versões muito recentes, em vez de supor como elas funcionam

**Papel do autor**
- Definir o produto e tomar as decisões. Por exemplo: não usar banco de dados, para o projeto ficar no ar sem manutenção; trocar o polling por SSE ao perceber que o painel parecia lento; adiar o login do painel; não bloquear pedidos fora do horário, para quem avalia o projeto conseguir testar
- Testar cada tela no navegador e pedir os ajustes de uso e de visual
- Revisar o que entrava no repositório

**Como o resultado foi conferido**
- `npm run build` compila os três projetos e confere os tipos do TypeScript antes de cada envio
- A API foi testada com requisições manuais (`curl`), tentando burlar as regras: preço falso enviado pelo navegador, bairro digitado errado, pular etapas do pedido, abaixo do pedido mínimo, JSON inválido
- Os commits feitos com a IA trazem a linha `Co-Authored-By`

O arquivo [`CLAUDE.md`](CLAUDE.md) é o "caderno" que a IA lê no começo de cada sessão: convenções de código, regras de negócio e as decisões tomadas, com data. Ele fica no repositório de propósito, para mostrar como o contexto foi passado para a ferramenta.

---

## Autor

Feito por **Arthur Victor Sena** · [GitHub](https://github.com/ArthurVictorSena)
<!-- TODO: adicionar o link do LinkedIn -->

As fotos dos produtos são do [Pexels](https://www.pexels.com/). A hamburgueria, os pedidos e os telefones de exemplo são fictícios.
