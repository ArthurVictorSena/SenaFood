import { fotoPexels } from './imagens'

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
  aberto: boolean // no futuro: botão "abrir/fechar loja" no painel admin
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
  aberto: true,
  horario: 'Ter a Dom, 18h às 23h',
  tempoEntrega: '30–45 min',
  taxaEntregaMinimaCentavos: 500,
  pedidoMinimoCentavos: 2000,
  avaliacao: 4.8,
  totalAvaliacoes: 320,
  destaquesIds: [10, 2, 14], // Combo Sena, Duplo Bacon, Sena Completo
}
