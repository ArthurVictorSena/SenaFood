/**
 * Deixa um texto "comparável": minúsculo, sem acentos e sem espaços nas pontas.
 * Assim "São José", "sao jose" e " SÃO JOSÉ " viram todos "sao jose".
 *
 * Usado na busca do cardápio e para comparar nomes de bairros.
 */
export function normalizarTexto(texto: string): string {
  return (
    texto
      // "NFD" separa a letra do acento: "ã" vira "a" + "~"
      .normalize('NFD')
      // ...e esta expressão remove os acentos soltos
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim()
  )
}

/** Mantém só os números: "(11) 98765-4321" → "11987654321" */
export function somenteDigitos(texto: string): string {
  return texto.replace(/\D/g, '')
}

/** Formata enquanto a pessoa digita: "11987654321" → "(11) 98765-4321" */
export function formatarTelefone(texto: string): string {
  const d = somenteDigitos(texto).slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/** Formata enquanto a pessoa digita: "01310100" → "01310-100" */
export function formatarCep(texto: string): string {
  const d = somenteDigitos(texto).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}
