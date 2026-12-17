import type { DadosEntrega, ItemPedido, Pedido } from '@senafood/shared'
import type { ItemCarrinho } from '../store/carrinho'

// =============================================================
// PEDIDOS — versão provisória, até a API existir.
//
// Os pedidos são guardados no localStorage do navegador para a página
// de acompanhamento funcionar mesmo recarregando. Quando a API existir,
// criarPedido vira um POST /pedidos e buscarPedido vira um GET /pedidos/:id,
// e as telas não precisam mudar.
// =============================================================

const CHAVE = 'senafood-pedidos'

function lerPedidos(): Pedido[] {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as Pedido[]
  } catch {
    return [] // se o conteúdo estiver corrompido, começa do zero em vez de quebrar
  }
}

type NovoPedido = {
  cliente: DadosEntrega
  itens: ItemCarrinho[]
  taxaEntregaCentavos: number
}

export async function criarPedido({ cliente, itens, taxaEntregaCentavos }: NovoPedido): Promise<Pedido> {
  await new Promise((resolver) => setTimeout(resolver, 700)) // simula o tempo do servidor

  // Transforma os itens do carrinho em itens do pedido, COPIANDO nome e preço.
  // (Na API real, o preço virá do banco de dados, não do navegador.)
  const itensPedido: ItemPedido[] = itens.map((item) => ({
    produtoId: item.produto.id,
    nome: item.produto.nome,
    precoUnitarioCentavos: item.produto.precoCentavos,
    quantidade: item.quantidade,
  }))

  const subtotalCentavos = itensPedido.reduce((soma, i) => soma + i.precoUnitarioCentavos * i.quantidade, 0)

  const pedidos = lerPedidos()
  const pedido: Pedido = {
    // Número sequencial: o primeiro pedido é o #1001
    id: (pedidos.at(-1)?.id ?? 1000) + 1,
    status: 'RECEBIDO',
    cliente,
    itens: itensPedido,
    subtotalCentavos,
    taxaEntregaCentavos,
    totalCentavos: subtotalCentavos + taxaEntregaCentavos,
    criadoEm: new Date().toISOString(),
  }

  localStorage.setItem(CHAVE, JSON.stringify([...pedidos, pedido]))
  return pedido
}

export async function buscarPedido(id: number): Promise<Pedido | null> {
  await new Promise((resolver) => setTimeout(resolver, 300))
  return lerPedidos().find((pedido) => pedido.id === id) ?? null
}
