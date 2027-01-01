import {
  calcularTaxaEntrega,
  formatarPreco,
  PEDIDO_MINIMO_CENTAVOS,
  type ItemPedido,
  type NovoPedido,
  type Pedido,
} from '@senafood/shared'
import { buscarProduto } from '../dados/cardapio.ts'
import { consultarCep } from './consultarCep.ts'
import { ErroDeNegocio } from './erros.ts'

/**
 * Transforma o que o site enviou (ids + quantidades + dados de entrega)
 * em um pedido completo, com TODOS os valores calculados aqui no servidor.
 * Se alguma regra não for cumprida, lança ErroDeNegocio com o motivo.
 * Omit<Pedido, 'id'>: tudo do pedido menos o número, que é dado ao salvar.
 */
export async function montarPedido({ cliente, itens }: NovoPedido): Promise<Omit<Pedido, 'id'>> {
  // ---------- 1. Itens: preço vem do cardápio da API, nunca do navegador ----------
  // Se o mesmo produto vier repetido na lista, soma as quantidades
  const quantidades = new Map<number, number>()
  for (const { produtoId, quantidade } of itens) {
    quantidades.set(produtoId, (quantidades.get(produtoId) ?? 0) + quantidade)
  }

  const itensPedido: ItemPedido[] = [...quantidades].map(([produtoId, quantidade]) => {
    const produto = buscarProduto(produtoId)
    if (!produto) throw new ErroDeNegocio(`O produto ${produtoId} não existe no cardápio.`)
    if (!produto.disponivel) throw new ErroDeNegocio(`"${produto.nome}" está esgotado no momento.`)

    // O item COPIA nome e preço de agora: se o preço mudar amanhã, este pedido não muda
    return { produtoId, nome: produto.nome, precoUnitarioCentavos: produto.precoCentavos, quantidade }
  })

  const subtotalCentavos = itensPedido.reduce((soma, i) => soma + i.precoUnitarioCentavos * i.quantidade, 0)

  // ---------- 2. Pedido mínimo ----------
  if (subtotalCentavos < PEDIDO_MINIMO_CENTAVOS) {
    throw new ErroDeNegocio(`O pedido mínimo é de ${formatarPreco(PEDIDO_MINIMO_CENTAVOS)} (sem a taxa de entrega).`)
  }

  // ---------- 3. Taxa de entrega: pelo bairro OFICIAL do CEP ----------
  let bairro = cliente.bairro
  let cidade = cliente.cidade
  try {
    const oficial = await consultarCep(cliente.cep)
    if (!oficial) throw new ErroDeNegocio('CEP não encontrado. Confira o CEP informado.')
    // Alguns CEPs (cidades pequenas) não têm bairro no ViaCEP: aí usamos o digitado
    if (oficial.bairro) bairro = oficial.bairro
    if (oficial.cidade) cidade = oficial.cidade
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) throw erro
    // TRADE-OFF: se o ViaCEP estiver fora do ar, usamos o bairro digitado em vez
    // de recusar o pedido. Perder uma venda por falha de um serviço de terceiros
    // seria pior do que, raramente, cobrar a taxa de um bairro digitado errado.
    console.warn(`[pedidos] ViaCEP indisponível; usando o bairro informado pelo cliente.`, erro)
  }

  const { taxaCentavos } = calcularTaxaEntrega(bairro, cidade)

  // ---------- 4. O pedido pronto ----------
  return {
    status: 'RECEBIDO',
    cliente: {
      ...cliente,
      // Troco só faz sentido para pagamento em dinheiro
      trocoPara: cliente.pagamento === 'DINHEIRO' ? cliente.trocoPara : undefined,
    },
    itens: itensPedido,
    subtotalCentavos,
    taxaEntregaCentavos: taxaCentavos,
    totalCentavos: subtotalCentavos + taxaCentavos,
    criadoEm: new Date().toISOString(), // a hora também é do servidor, não do computador do cliente
  }
}
