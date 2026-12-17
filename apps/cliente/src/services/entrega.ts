import { normalizarTexto } from '@senafood/shared'

// =============================================================
// TAXA DE ENTREGA POR BAIRRO — provisória, até a API existir.
//
// No sistema real, esta tabela fica no banco de dados e o dono do
// restaurante edita pelo painel admin. E quem calcula é a API:
// o site só MOSTRA o valor, porque um valor calculado no navegador
// pode ser alterado por qualquer pessoa.
// =============================================================

// Bairros atendidos (região central de São Paulo, só para demonstração)
const TAXAS_POR_BAIRRO: Record<string, number> = {
  'bela vista': 500,
  consolacao: 500,
  republica: 500,
  se: 500,
  liberdade: 600,
  'cerqueira cesar': 700,
  'jardim paulista': 700,
  'santa cecilia': 700,
  aclimacao: 800,
  pinheiros: 900,
  'vila mariana': 900,
  perdizes: 1000,
  moema: 1000,
}

// Para quem testar o portfólio com o CEP de outra cidade: em vez de bloquear
// o pedido ("não entregamos aí"), aplicamos uma taxa padrão e avisamos.
// Num restaurante de verdade, aqui o pedido seria recusado.
const TAXA_PADRAO_DEMONSTRACAO = 1290

export type CalculoEntrega = {
  taxaCentavos: number
  bairroAtendido: boolean // false = taxa padrão de demonstração
}

export function calcularTaxaEntrega(bairro: string): CalculoEntrega {
  // normalizarTexto: "Consolação" e "consolacao" viram a mesma coisa
  const taxa = TAXAS_POR_BAIRRO[normalizarTexto(bairro)]

  if (taxa !== undefined) {
    return { taxaCentavos: taxa, bairroAtendido: true }
  }
  return { taxaCentavos: TAXA_PADRAO_DEMONSTRACAO, bairroAtendido: false }
}
