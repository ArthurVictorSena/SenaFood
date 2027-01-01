import { DESCRICAO_HORARIO, fotoPexels, PEDIDO_MINIMO_CENTAVOS } from '@senafood/shared'

// =============================================================
// DADOS DO RESTAURANTE — provisórios, até a API existir.
// No futuro, o dono vai editar estas informações pelo painel admin
// (horário, taxa mínima, se está aberto...). Por isso ficam em um
// lugar separado, e não escritas direto na tela.
// =============================================================

export type Restaurante = {
  nome: string
  slogan: string
  capaUrl: string
  // "Aberto/Fechado" não fica aqui: é calculado pelo horário (hook useFuncionamento)
  horario: string
  tempoEntrega: string
  taxaEntregaMinimaCentavos: number
  pedidoMinimoCentavos: number
  avaliacao: number
  totalAvaliacoes: number
  // ids dos produtos que aparecem na vitrine "Mais pedidos"
  destaquesIds: number[]
}

export const restaurante: Restaurante = {
  nome: 'SenaFood Burgers',
  slogan: 'Hambúrgueres artesanais, feitos na hora com blend da casa.',
  capaUrl: fotoPexels(37358770, 1600, 560),
  // O texto vem junto da regra do horário (pacote compartilhado), para não divergir
  horario: DESCRICAO_HORARIO,
  tempoEntrega: '30–45 min',
  taxaEntregaMinimaCentavos: 500,
  // Vem do pacote compartilhado: o MESMO valor que a API usa para recusar pedidos pequenos
  pedidoMinimoCentavos: PEDIDO_MINIMO_CENTAVOS,
  avaliacao: 4.8,
  totalAvaliacoes: 320,
  destaquesIds: [10, 2, 14], // Combo Sena, Duplo Bacon, Sena Completo
}
