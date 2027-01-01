import { ouvirCanal, type Cardapio, type Produto, type SituacaoCanal } from '@senafood/shared'
import { chamarApi, URL_API } from './api'

// O cardápio agora mora na API (apps/api/src/dados/cardapio.ts).
// A tela continua chamando buscarCardapio() como antes: só o "dentro"
// desta função mudou, de dados escritos aqui para uma requisição à API.
export type { Cardapio }

/** Busca o cardápio na API (GET /cardapio). */
export function buscarCardapio(): Promise<Cardapio> {
  return chamarApi<Cardapio>('/cardapio')
}

/**
 * Fica "na linha" com a API (GET /cardapio/eventos): aoMudar é chamado
 * na hora em que o painel edita um produto (preço novo, esgotado...).
 * Devolve a função que desliga o canal.
 */
export function ouvirCardapio(
  aoMudar: (produto: Produto) => void,
  aoMudarSituacao: (situacao: SituacaoCanal) => void,
): () => void {
  return ouvirCanal<Produto>(`${URL_API}/cardapio/eventos`, 'produto', aoMudar, aoMudarSituacao)
}
