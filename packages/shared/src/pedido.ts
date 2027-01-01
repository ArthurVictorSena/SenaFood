import { z } from 'zod'
import { somenteDigitos } from './texto.ts'
import { STATUS_PEDIDO, type StatusPedido } from './tipos.ts'

// Mensagens padrão do Zod em português ("Entrada inválida: esperado string...").
// As nossas mensagens personalizadas continuam valendo; isto só traduz as
// mensagens que não escrevemos (por exemplo, um campo que nem foi enviado).
z.config(z.locales.ptBR())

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

/** Valor mínimo dos produtos (sem a taxa) para aceitar um pedido: R$ 20,00 */
export const PEDIDO_MINIMO_CENTAVOS = 2000

/** Limite de unidades de um mesmo produto em um pedido (evita pedidos absurdos) */
export const QUANTIDADE_MAXIMA_POR_ITEM = 20

// O que o SITE envia para a API ao finalizar a compra.
// Repare: só o ID do produto e a quantidade. Nada de preço, subtotal
// ou taxa: esses valores a API calcula sozinha, com os preços dela.
// Se o navegador mandasse o preço, qualquer pessoa poderia editar a
// requisição e pagar R$ 0,01 num hambúrguer.
export const novoPedidoSchema = z.object({
  cliente: dadosEntregaSchema,
  itens: z
    .array(
      z.object({
        produtoId: z.number().int().positive(),
        quantidade: z
          .number()
          .int()
          .min(1)
          .max(QUANTIDADE_MAXIMA_POR_ITEM, `Máximo de ${QUANTIDADE_MAXIMA_POR_ITEM} unidades de cada produto`),
      }),
    )
    .min(1, 'O pedido precisa ter pelo menos um item')
    .max(50, 'Itens demais em um só pedido'),
})

export type NovoPedido = z.infer<typeof novoPedidoSchema>

// O que o PAINEL envia para mudar o status de um pedido: { "status": "EM_PREPARO" }
// z.enum aceita só um dos status que existem; qualquer outro texto é recusado.
export const alteracaoStatusSchema = z.object({
  status: z.enum(STATUS_PEDIDO, 'Status inválido'),
})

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
