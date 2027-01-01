import { normalizarTexto } from './texto.ts'

// =============================================================
// TAXA DE ENTREGA POR BAIRRO
//
// Usada nos DOIS lados:
//   - no site, para mostrar uma ESTIMATIVA enquanto a pessoa preenche
//   - na API, para calcular o valor que vale de verdade
// O site só mostra; quem decide é a API, porque um valor calculado
// no navegador pode ser alterado por qualquer pessoa.
// =============================================================

// Só entregamos nesta cidade (comparação sem acento e em minúsculas)
const CIDADE_ATENDIDA = 'sao paulo'

// Bairros atendidos (região central de São Paulo, só para demonstração).
// Map em vez de objeto comum: num objeto, procurar "constructor" ou
// "toString" encontraria funções escondidas do JavaScript. O Map só
// guarda o que colocamos nele.
const TAXAS_POR_BAIRRO = new Map<string, number>([
  ['bela vista', 500],
  ['consolacao', 500],
  ['republica', 500],
  ['se', 500],
  ['liberdade', 600],
  ['cerqueira cesar', 700],
  ['jardim paulista', 700],
  ['santa cecilia', 700],
  ['aclimacao', 800],
  ['pinheiros', 900],
  ['vila mariana', 900],
  ['perdizes', 1000],
  ['moema', 1000],
])

// Para quem testar o portfólio com o CEP de outra cidade: em vez de bloquear
// o pedido ("não entregamos aí"), aplicamos uma taxa padrão e avisamos.
// Num restaurante de verdade, aqui o pedido seria recusado.
export const TAXA_PADRAO_DEMONSTRACAO = 1290

export type CalculoEntrega = {
  taxaCentavos: number
  bairroAtendido: boolean // false = taxa padrão de demonstração
}

/**
 * Calcula a taxa pelo bairro, conferindo também a cidade:
 * existe "Bela Vista" e "Liberdade" em várias cidades do Brasil.
 * A cidade pode vir como "São Paulo" (ViaCEP) ou "São Paulo - SP" (formulário).
 */
export function calcularTaxaEntrega(bairro: string, cidade: string): CalculoEntrega {
  const cidadeSemUf = normalizarTexto(cidade.split(' - ')[0])
  const taxa = cidadeSemUf === CIDADE_ATENDIDA ? TAXAS_POR_BAIRRO.get(normalizarTexto(bairro)) : undefined

  if (taxa !== undefined) {
    return { taxaCentavos: taxa, bairroAtendido: true }
  }
  return { taxaCentavos: TAXA_PADRAO_DEMONSTRACAO, bairroAtendido: false }
}
