import type { ContentfulStatusCode } from 'hono/utils/http-status'

/**
 * Erro "esperado": o pedido foi recusado por uma regra de negócio
 * (produto esgotado, abaixo do mínimo, mudança de status proibida...).
 *
 * Qualquer parte da API pode fazer `throw new ErroDeNegocio('...')`.
 * O app.ts captura esse erro e responde ao navegador com o status e a
 * mensagem, que o site mostra para a pessoa. Erros INESPERADOS (bugs)
 * viram um "500 erro interno" genérico, sem expor detalhes do código.
 *
 * Status mais usados:
 *   400 = dados mal formatados · 404 = não encontrado
 *   409 = conflito com o estado atual · 422 = dados ok, mas a regra não permite
 */
export class ErroDeNegocio extends Error {
  status: ContentfulStatusCode

  constructor(mensagem: string, status: ContentfulStatusCode = 422) {
    super(mensagem)
    this.name = 'ErroDeNegocio'
    this.status = status
  }
}
