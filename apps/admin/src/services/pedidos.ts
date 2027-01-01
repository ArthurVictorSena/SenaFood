import { ouvirCanal, type Pedido, type SituacaoCanal, type StatusPedido } from '@senafood/shared'
import { chamarApi, URL_API } from './api'

// =============================================================
// PEDIDOS DO PAINEL — agora vêm da API.
//
// Os pedidos de exemplo e a lista "na memória" mudaram para a API
// (apps/api/src/dados). O painel e o site do cliente leem e escrevem
// no MESMO lugar, e é assim que os dois "conversam": o cliente faz
// um pedido, o painel enxerga; o painel muda o status, o cliente vê.
// =============================================================

/** Lista todos os pedidos (GET /pedidos). */
export function listarPedidos(): Promise<Pedido[]> {
  return chamarApi<Pedido[]>('/pedidos')
}

/**
 * Muda o status de um pedido (PATCH /pedidos/:id/status).
 * Se a regra não permitir, a API recusa e a mensagem dela vem no erro.
 */
export function alterarStatus(id: number, novoStatus: StatusPedido): Promise<Pedido> {
  return chamarApi<Pedido>(`/pedidos/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: novoStatus }),
  })
}

/**
 * Fica "na linha" com a API (GET /pedidos/eventos, canal aberto):
 * aoMudar é chamado NA HORA em que um pedido é criado no site ou
 * muda de status (inclusive por outra pessoa, em outro computador).
 * Devolve a função que desliga o canal.
 */
export function ouvirPedidos(
  aoMudar: (pedido: Pedido) => void,
  aoMudarSituacao: (situacao: SituacaoCanal) => void,
): () => void {
  return ouvirCanal<Pedido>(`${URL_API}/pedidos/eventos`, 'pedido', aoMudar, aoMudarSituacao)
}
