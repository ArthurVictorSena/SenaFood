// Intl.NumberFormat já vem no JavaScript e sabe formatar moeda em
// qualquer país. Criamos uma vez só e reaproveitamos (é mais rápido).
const formatadorReal = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

/** Converte centavos em texto de moeda: 2750 → "R$ 27,50" */
export function formatarPreco(centavos: number): string {
  return formatadorReal.format(centavos / 100)
}
