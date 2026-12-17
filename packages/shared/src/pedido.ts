import { z } from 'zod'
import { somenteDigitos } from './texto.ts'
import type { StatusPedido } from './tipos.ts'

// =============================================================
// REGRAS DO PEDIDO — compartilhadas entre o site e a API.
//
// O "schema" do Zod descreve como os dados DEVEM ser. Ele é usado:
//   - no site: para mostrar erros no formulário enquanto a pessoa digita
//   - na API (futuro): para recusar dados inválidos que cheguem ao servidor
// Uma regra, escrita uma vez, valendo nos dois lados.
// =============================================================

export const FORMAS_PAGAMENTO = ['PIX', 'CARTAO', 'DINHEIRO'] as const
export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number]

export const ROTULOS_PAGAMENTO: Record<FormaPagamento, string> = {
  PIX: 'Pix',
  CARTAO: 'Cartão na entrega',
  DINHEIRO: 'Dinheiro',
}

export const dadosEntregaSchema = z.object({
  nome: z.string().trim().min(3, 'Informe seu nome completo'),

  // refine = regra personalizada: aceita "(11) 98765-4321", mas conta só os dígitos
  telefone: z.string().refine((valor) => {
    const digitos = somenteDigitos(valor).length
    return digitos === 10 || digitos === 11
  }, 'Telefone inválido. Use DDD + número'),

  cep: z.string().refine((valor) => somenteDigitos(valor).length === 8, 'O CEP deve ter 8 dígitos'),
  rua: z.string().trim().min(2, 'Informe a rua'),
  numero: z.string().trim().min(1, 'Informe o número'),
  complemento: z.string().trim().max(60, 'Máximo de 60 caracteres').optional(),
  bairro: z.string().trim().min(2, 'Informe o bairro'),
  cidade: z.string().trim().min(2, 'Informe a cidade'),

  pagamento: z.enum(FORMAS_PAGAMENTO, 'Escolha a forma de pagamento'),
  trocoPara: z.string().optional(),
  observacao: z.string().trim().max(200, 'Máximo de 200 caracteres').optional(),
})

// z.infer cria o TIPO TypeScript a partir do schema: não precisamos escrever
// o "type DadosEntrega = { nome: string; ... }" à mão (e ele nunca fica desatualizado).
export type DadosEntrega = z.infer<typeof dadosEntregaSchema>

// Um item do pedido guarda uma CÓPIA do nome e do preço do momento da compra.
// Se o preço do produto mudar amanhã, o pedido de hoje continua correto.
export type ItemPedido = {
  produtoId: number
  nome: string
  precoUnitarioCentavos: number
  quantidade: number
}

export type Pedido = {
  id: number
  status: StatusPedido
  cliente: DadosEntrega
  itens: ItemPedido[]
  subtotalCentavos: number
  taxaEntregaCentavos: number
  totalCentavos: number
  criadoEm: string // data em texto ISO: "2026-12-16T23:40:00.000Z"
}
