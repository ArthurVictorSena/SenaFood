// Os "moldes" dos dados do SenaFood. Escritos uma vez, usados nos 3 projetos.
// Se um campo mudar aqui, o TypeScript avisa onde mais precisa ser ajustado.

export type Categoria = {
  id: number
  nome: string
  ordem: number
}

export type Produto = {
  id: number
  categoriaId: number
  nome: string
  descricao: string
  precoCentavos: number // dinheiro sempre em centavos: R$ 27,50 = 2750
  imagemUrl: string | null
  disponivel: boolean
}

/** O cardápio completo, como a API devolve em GET /cardapio */
export type Cardapio = {
  categorias: Categoria[]
  produtos: Produto[]
}

// Caminho do pedido: RECEBIDO → EM_PREPARO → SAIU_PARA_ENTREGA → ENTREGUE
// (ou CANCELADO). "as const" trava a lista para o TypeScript conhecer cada valor.
export const STATUS_PEDIDO = [
  'RECEBIDO',
  'EM_PREPARO',
  'SAIU_PARA_ENTREGA',
  'ENTREGUE',
  'CANCELADO',
] as const

// Gera o tipo 'RECEBIDO' | 'EM_PREPARO' | ... a partir da lista acima,
// assim não precisamos escrever os status duas vezes.
export type StatusPedido = (typeof STATUS_PEDIDO)[number]

// Texto amigável de cada status, para mostrar na tela (cliente e admin).
// Record<StatusPedido, string> obriga a ter um texto para CADA status:
// se um status novo for criado, o TypeScript acusa que falta o rótulo dele.
export const ROTULOS_STATUS: Record<StatusPedido, string> = {
  RECEBIDO: 'Pedido recebido',
  EM_PREPARO: 'Em preparo',
  SAIU_PARA_ENTREGA: 'Saiu para entrega',
  ENTREGUE: 'Entregue',
  CANCELADO: 'Cancelado',
}

// =============================================================
// REGRA DE NEGÓCIO: para onde cada status pode ir.
// O pedido anda UMA etapa por vez (não dá para pular de "Recebido"
// para "Entregue"). Também pode VOLTAR uma etapa, para corrigir um
// clique errado. CANCELADO é final: dali não sai mais.
// Fica no pacote compartilhado porque o painel usa para mostrar os
// botões certos e a API vai usar para recusar mudanças inválidas.
// =============================================================
export const PROXIMO_STATUS: Record<StatusPedido, StatusPedido | null> = {
  RECEBIDO: 'EM_PREPARO',
  EM_PREPARO: 'SAIU_PARA_ENTREGA',
  SAIU_PARA_ENTREGA: 'ENTREGUE',
  ENTREGUE: null, // null = não há próxima etapa
  CANCELADO: null,
}

// Para corrigir erros: cada status pode voltar para a etapa anterior.
// ENTREGUE também volta (o "Confirmar entrega" é um clique só no cartão,
// fácil de apertar sem querer). CANCELADO não volta: o cancelamento já
// pede confirmação, e o cliente pode ter sido avisado.
export const STATUS_ANTERIOR: Record<StatusPedido, StatusPedido | null> = {
  RECEBIDO: null, // primeira etapa: não há para onde voltar
  EM_PREPARO: 'RECEBIDO',
  SAIU_PARA_ENTREGA: 'EM_PREPARO',
  ENTREGUE: 'SAIU_PARA_ENTREGA',
  CANCELADO: null,
}

/** Pode cancelar enquanto o pedido não terminou (inclusive na rua: cliente ausente, endereço errado...) */
export function podeCancelar(status: StatusPedido): boolean {
  return status !== 'ENTREGUE' && status !== 'CANCELADO'
}

/** Diz se a mudança de "de" para "para" é permitida. */
export function transicaoPermitida(de: StatusPedido, para: StatusPedido): boolean {
  if (para === 'CANCELADO') return podeCancelar(de)
  // Permitido: avançar uma etapa OU voltar uma etapa
  return PROXIMO_STATUS[de] === para || STATUS_ANTERIOR[de] === para
}
