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

/**
 * Lê um preço digitado e devolve em centavos: "29,90" → 2990, "29.9" → 2990,
 * "R$ 29" → 2900. Devolve null se o texto não for um preço ("abc", "29,999").
 */
export function lerPreco(texto: string): number | null {
  let limpo = texto.replace(/R\$|\s/g, '')
  // Com vírgula, ela é a casa decimal (jeito brasileiro): "1.290,50" → "1290.50"
  if (limpo.includes(',')) limpo = limpo.replace(/\./g, '').replace(',', '.')
  // Só números, com no máximo 2 casas depois do ponto
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null
  // Math.round evita sobras de conta com vírgula: 29.9 * 100 = 2989.9999...
  return Math.round(Number(limpo) * 100)
}

/** Centavos → texto para um campo de edição (sem o "R$"): 2990 → "29,90" */
export function precoParaCampo(centavos: number): string {
  return (centavos / 100).toFixed(2).replace('.', ',')
}
