import { alteracaoProdutoSchema } from '@senafood/shared'
import { Hono } from 'hono'
import { sinoProdutos } from '../dados/avisos.ts'
import { atualizarProduto, buscarProduto, lerCardapio } from '../dados/cardapio.ts'
import { ErroDeNegocio } from '../regras/erros.ts'
import { abrirCanal, idDoEndereco, lerCorpo } from './comum.ts'

// Rotas que começam com /cardapio (o "/cardapio" é definido no app.ts)
//
//   site do cliente ──GET /cardapio─────────────────────▶ ┐
//   site do cliente ◀═GET /cardapio/eventos════════════▶ │  API (memória)
//   painel admin    ──PATCH /cardapio/produtos/7────────▶ ┘
export const rotasCardapio = new Hono()

// GET /cardapio → categorias + produtos, para o site montar a vitrine
rotasCardapio.get('/', (c) => c.json(lerCardapio()))

// GET /cardapio/eventos → canal aberto: cada produto editado no painel chega
// na hora ao site do cliente (preço novo, "Esgotado") e aos outros painéis abertos
rotasCardapio.get('/eventos', (c) => abrirCanal(c, { sino: sinoProdutos, evento: 'produto' }))

// PATCH /cardapio/produtos/7 → edita um produto (usado pelo painel)
// O corpo traz só o que mudou: { "disponivel": false } ou { "precoCentavos": 3190 }...
// ATENÇÃO: sem login, qualquer pessoa pode chamar esta rota. Numa demonstração
// tudo bem (reiniciar a API desfaz tudo); num restaurante de verdade, não.
rotasCardapio.patch('/produtos/:id', async (c) => {
  const id = idDoEndereco(c, 'produto')
  const produto = buscarProduto(id)
  if (!produto) throw new ErroDeNegocio(`Produto ${id} não encontrado.`, 404)

  // Mesmo schema que o formulário do painel usa
  const resultado = alteracaoProdutoSchema.safeParse(await lerCorpo(c))
  if (!resultado.success) {
    throw new ErroDeNegocio(`Dados inválidos: ${resultado.error.issues[0].message}`, 400)
  }

  // "Espalha" o produto antigo e, por cima, só os campos que vieram.
  // O Zod deixa de fora os campos que não foram enviados, então eles
  // não apagam nada: { ...produto, ...{ disponivel: false } } muda só o disponivel.
  // (Campos que não estão no schema, como "id", também são descartados pelo Zod.)
  const atualizado = { ...produto, ...resultado.data }
  atualizarProduto(atualizado)

  console.log(`[cardapio] Produto "${atualizado.nome}" editado:`, resultado.data)
  return c.json(atualizado)
})
