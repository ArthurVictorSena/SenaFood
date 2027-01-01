import { ErroApi, ouvirCanal, type NovoPedido, type Pedido, type SituacaoCanal } from '@senafood/shared'
import { chamarApi, URL_API } from './api'

// =============================================================
// PEDIDOS — agora quem guarda é a API.
//
// O site manda só o que o cliente ESCOLHEU (produtos, quantidades e
// dados de entrega). Preços, taxa e total são calculados pela API e
// voltam prontos no pedido criado.
// =============================================================

/** Envia o pedido para a API (POST /pedidos) e devolve o pedido criado, já com número. */
export function criarPedido(novoPedido: NovoPedido): Promise<Pedido> {
  return chamarApi<Pedido>('/pedidos', {
    method: 'POST',
    // JSON.stringify transforma o objeto em texto para viajar pela rede
    body: JSON.stringify(novoPedido),
  })
}

/** Busca um pedido (GET /pedidos/:id). Devolve null se ele não existir. */
export async function buscarPedido(id: number): Promise<Pedido | null> {
  try {
    return await chamarApi<Pedido>(`/pedidos/${id}`)
  } catch (erro) {
    // 404 não é "falha": só quer dizer que o pedido não existe.
    // Qualquer outro erro (API desligada, por exemplo) continua subindo.
    if (erro instanceof ErroApi && erro.status === 404) return null
    throw erro
  }
}

/**
 * Fica "na linha" com a API: aoMudar é chamado NA HORA em que o pedido
 * muda de status no painel (GET /pedidos/:id/eventos, canal aberto).
 * Devolve a função que desliga o canal.
 */
export function ouvirPedido(
  id: number,
  aoMudar: (pedido: Pedido) => void,
  aoMudarSituacao: (situacao: SituacaoCanal) => void,
): () => void {
  return ouvirCanal<Pedido>(`${URL_API}/pedidos/${id}/eventos`, 'pedido', aoMudar, aoMudarSituacao)
}
