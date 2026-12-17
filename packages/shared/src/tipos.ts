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
