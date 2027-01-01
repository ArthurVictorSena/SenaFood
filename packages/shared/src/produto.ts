import { z } from 'zod'

// =============================================================
// EDIÇÃO DE PRODUTOS — usado pelo painel (formulário) e pela API
// (PATCH /cardapio/produtos/:id). Mesmo molde nos dois lados:
// o painel avisa o erro antes de enviar, a API recusa se alguém
// mandar dados errados direto para ela.
// =============================================================

// Faixa de preço aceita. Evita preço zero (produto de graça por um
// clique errado) e valores absurdos (R$ 29.900 em vez de R$ 299,00).
export const PRECO_MINIMO_CENTAVOS = 100 // R$ 1,00
export const PRECO_MAXIMO_CENTAVOS = 50_000 // R$ 500,00

// Todos os campos são OPCIONAIS (.optional()): o painel manda só o que
// mudou. Pausar um produto, por exemplo, envia apenas { disponivel: false }.
export const alteracaoProdutoSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(2, 'O nome precisa ter pelo menos 2 letras')
      .max(60, 'O nome pode ter no máximo 60 caracteres')
      .optional(),
    descricao: z.string().trim().max(200, 'A descrição pode ter no máximo 200 caracteres').optional(),
    precoCentavos: z
      .number('Informe um preço válido')
      .int('O preço precisa estar em centavos (número inteiro)')
      .min(PRECO_MINIMO_CENTAVOS, 'O preço mínimo é R$ 1,00')
      .max(PRECO_MAXIMO_CENTAVOS, 'O preço máximo é R$ 500,00')
      .optional(),
    disponivel: z.boolean('Disponível deve ser verdadeiro ou falso').optional(),
  })
  // refine no objeto inteiro: pelo menos UM campo precisa vir preenchido
  .refine((dados) => Object.values(dados).some((valor) => valor !== undefined), 'Nada para alterar.')

export type AlteracaoProduto = z.infer<typeof alteracaoProdutoSchema>
