import { alteracaoStatusSchema, novoPedidoSchema, ROTULOS_STATUS, transicaoPermitida } from '@senafood/shared'
import { Hono, type Context } from 'hono'
import { sinoPedidos } from '../dados/avisos.ts'
import { atualizarPedido, buscarPedido, listarPedidos, salvarPedido } from '../dados/pedidos.ts'
import { ErroDeNegocio } from '../regras/erros.ts'
import { montarPedido } from '../regras/montarPedido.ts'
import { abrirCanal, idDoEndereco, lerCorpo } from './comum.ts'

// =============================================================
// ROTAS DE PEDIDOS — a "conversa" entre os dois sites passa por aqui:
//
//   site do cliente ──POST /pedidos───────────────────▶ ┐
//   site do cliente ──GET /pedidos/1009───────────────▶ │
//   site do cliente ◀═GET /pedidos/1009/eventos═══════▶ │  API (memória)
//   painel admin    ──GET /pedidos────────────────────▶ │
//   painel admin    ◀═GET /pedidos/eventos════════════▶ │
//   painel admin    ──PATCH /pedidos/1009/status──────▶ ┘
//
// As rotas "eventos" (═══) ficam ABERTAS: a API avisa o navegador
// no instante em que um pedido muda, sem o navegador perguntar.
// =============================================================

export const rotasPedidos = new Hono()

/** Lê o número do pedido do endereço (/pedidos/1009 → 1009) e busca o pedido. */
function pedidoDoEndereco(c: Context) {
  const id = idDoEndereco(c, 'pedido')
  const pedido = buscarPedido(id)
  if (!pedido) throw new ErroDeNegocio(`Pedido #${id} não encontrado.`, 404)
  return pedido
}

// GET /pedidos → todos os pedidos (usado pelo painel)
// ATENÇÃO: sem login, qualquer pessoa pode ler esta lista (nomes, telefones,
// endereços). Para uma demonstração com dados fictícios tudo bem; com dados
// reais, esta rota precisaria de autenticação.
rotasPedidos.get('/', (c) => c.json(listarPedidos()))

// GET /pedidos/eventos → canal aberto com TODAS as mudanças (usado pelo painel:
// pedido novo e mudança de status aparecem na hora).
// Fica ANTES de '/:id', senão "eventos" seria lido como número de pedido.
rotasPedidos.get('/eventos', (c) => abrirCanal(c, { sino: sinoPedidos, evento: 'pedido' }))

// GET /pedidos/1009 → um pedido (usado na página de acompanhamento do cliente)
rotasPedidos.get('/:id', (c) => c.json(pedidoDoEndereco(c)))

// GET /pedidos/1009/eventos → canal aberto só com as mudanças DESTE pedido
// (usado na página de acompanhamento: o cliente não recebe pedidos dos outros)
rotasPedidos.get('/:id/eventos', (c) => {
  const pedido = pedidoDoEndereco(c) // 404 se não existir, antes de abrir o canal
  return abrirCanal(c, {
    sino: sinoPedidos,
    evento: 'pedido',
    filtro: (mudou) => mudou.id === pedido.id,
    inicial: pedido,
  })
})

// POST /pedidos → cria um pedido (usado no checkout)
rotasPedidos.post('/', async (c) => {
  // 1. Confere o FORMATO dos dados com o mesmo schema do formulário do site
  const resultado = novoPedidoSchema.safeParse(await lerCorpo(c))
  if (!resultado.success) {
    // 400 + a lista de problemas, campo por campo
    const detalhes = resultado.error.issues.map((problema) => ({
      campo: problema.path.join('.'),
      mensagem: problema.message,
    }))
    return c.json({ erro: `Dados inválidos: ${detalhes[0].mensagem}`, detalhes }, 400)
  }

  // 2. Aplica as regras de negócio e calcula os valores (pode lançar ErroDeNegocio)
  const dados = await montarPedido(resultado.data)

  // 3. Guarda e responde 201 ("criado") com o pedido completo
  const pedido = salvarPedido(dados)
  console.log(`[pedidos] Novo pedido #${pedido.id} de ${pedido.cliente.nome}`)
  return c.json(pedido, 201)
})

// PATCH /pedidos/1009/status → muda o status (usado pelo painel)
// PATCH = "alterar uma parte" do recurso (só o status, não o pedido inteiro)
rotasPedidos.patch('/:id/status', async (c) => {
  const pedido = pedidoDoEndereco(c)

  const resultado = alteracaoStatusSchema.safeParse(await lerCorpo(c))
  if (!resultado.success) throw new ErroDeNegocio('Status inválido.', 400)
  const novoStatus = resultado.data.status

  // A MESMA regra que o painel usa para mostrar os botões, agora valendo no servidor.
  // 409 = "conflito": o pedido não está num estado que permita essa mudança.
  if (!transicaoPermitida(pedido.status, novoStatus)) {
    throw new ErroDeNegocio(
      `Não é possível mudar o pedido #${pedido.id} de "${ROTULOS_STATUS[pedido.status]}" para "${ROTULOS_STATUS[novoStatus]}".`,
      409,
    )
  }

  const atualizado = { ...pedido, status: novoStatus }
  atualizarPedido(atualizado)
  return c.json(atualizado)
})
