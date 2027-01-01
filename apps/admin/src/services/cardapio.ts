import { ouvirCanal, type AlteracaoProduto, type Cardapio, type Produto, type SituacaoCanal } from '@senafood/shared'
import { chamarApi, URL_API } from './api'

// =============================================================
// CARDÁPIO DO PAINEL — leitura e edição dos produtos na API.
// Toda edição feita aqui chega na hora ao site do cliente.
// =============================================================

/** Busca o cardápio inteiro (GET /cardapio). */
export function buscarCardapio(): Promise<Cardapio> {
  return chamarApi<Cardapio>('/cardapio')
}

/**
 * Edita um produto (PATCH /cardapio/produtos/:id). Mande só o que mudou:
 * alterarProduto(7, { disponivel: false }) pausa a Coca-Cola.
 * Devolve o produto já atualizado.
 */
export function alterarProduto(id: number, mudancas: AlteracaoProduto): Promise<Produto> {
  return chamarApi<Produto>(`/cardapio/produtos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(mudancas),
  })
}

/**
 * Fica "na linha" com a API (GET /cardapio/eventos): aoMudar é chamado
 * quando um produto é editado, inclusive em OUTRO painel aberto.
 * Devolve a função que desliga o canal.
 */
export function ouvirCardapio(
  aoMudar: (produto: Produto) => void,
  aoMudarSituacao: (situacao: SituacaoCanal) => void,
): () => void {
  return ouvirCanal<Produto>(`${URL_API}/cardapio/eventos`, 'produto', aoMudar, aoMudarSituacao)
}
