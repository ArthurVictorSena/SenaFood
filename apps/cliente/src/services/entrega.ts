import { calcularTaxaEntrega, type CalculoEntrega } from '@senafood/shared'

// =============================================================
// ESTIMATIVA DA TAXA DE ENTREGA, mostrada enquanto a pessoa preenche
// o endereço. Usa a mesma tabela da API (pacote compartilhado), mas
// o valor que vale é o que a API calcula ao receber o pedido: ela
// confere o bairro oficial do CEP, que não dá para editar.
// =============================================================

export function estimarTaxaEntrega(bairro: string, cidade: string): CalculoEntrega {
  return calcularTaxaEntrega(bairro, cidade)
}
