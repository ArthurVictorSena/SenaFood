// =============================================================
// CONVERSA COM A API — usada pelo site do cliente E pelo painel.
//
// Dois jeitos de conversar:
//   - criarClienteApi: pergunta e resposta (buscar, criar, alterar)
//   - ouvirCanal: canal aberto em que a API AVISA quando algo muda
//
// fetch() sozinho não acusa erro quando o servidor responde
// "400 dados inválidos" ou "404 não encontrado": ele só falha se
// a internet cair. Esta função junta os dois casos num erro só,
// já com a mensagem em português que a API mandou.
// =============================================================

/** Erro vindo da conversa com a API. status 0 = nem chegou no servidor. */
export class ErroApi extends Error {
  status: number

  constructor(mensagem: string, status: number) {
    super(mensagem)
    this.name = 'ErroApi'
    this.status = status
  }
}

/**
 * Situação de um canal de avisos:
 * - conectado: ligado, recebendo avisos
 * - reconectando: caiu (API reiniciando, internet oscilou); o navegador tenta de novo sozinho
 * - encerrado: a API recusou o canal (ex.: o pedido não existe mais) e o navegador desistiu
 */
export type SituacaoCanal = 'conectado' | 'reconectando' | 'encerrado'

/**
 * Escuta um canal de avisos da API (Server-Sent Events).
 * Cada aviso com o nome "evento" é convertido de JSON e entregue em aoReceber.
 * Devolve a função que fecha o canal (chame ao sair da tela!).
 *
 * EventSource é uma peça do próprio navegador: ele mantém a conexão aberta
 * e, se ela cair, RECONECTA SOZINHO. Não precisamos programar isso.
 */
export function ouvirCanal<T>(
  url: string,
  evento: string,
  aoReceber: (dado: T) => void,
  aoMudarSituacao?: (situacao: SituacaoCanal) => void,
): () => void {
  const fonte = new EventSource(url)

  fonte.addEventListener(evento, (mensagem) => {
    // O aviso chega como texto; JSON.parse transforma de volta em objeto
    aoReceber(JSON.parse((mensagem as MessageEvent).data as string) as T)
  })
  fonte.onopen = () => aoMudarSituacao?.('conectado')
  fonte.onerror = () => {
    // CLOSED = o navegador desistiu de reconectar; senão, ele ainda está tentando
    aoMudarSituacao?.(fonte.readyState === EventSource.CLOSED ? 'encerrado' : 'reconectando')
  }

  return () => fonte.close()
}

/**
 * Cria a função que conversa com a API num endereço base.
 * Cada app cria a sua: const chamarApi = criarClienteApi('http://localhost:3000')
 * e depois usa:        const pedido = await chamarApi<Pedido>('/pedidos/1001')
 */
export function criarClienteApi(urlBase: string) {
  return async function chamarApi<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
    let resposta: Response
    try {
      resposta = await fetch(`${urlBase}${caminho}`, {
        ...opcoes,
        // Avisa o servidor que estamos mandando (e esperando) JSON
        headers: { 'Content-Type': 'application/json', ...opcoes.headers },
      })
    } catch {
      // fetch só "lança" erro quando nem consegue falar com o servidor
      throw new ErroApi('Não foi possível falar com o servidor. Verifique se a API está ligada.', 0)
    }

    // .catch(() => null): se a resposta não for JSON, não quebra aqui
    const corpo: unknown = await resposta.json().catch(() => null)

    if (!resposta.ok) {
      const mensagem =
        corpo && typeof corpo === 'object' && 'erro' in corpo && typeof corpo.erro === 'string'
          ? corpo.erro
          : `O servidor respondeu com erro ${resposta.status}.`
      throw new ErroApi(mensagem, resposta.status)
    }

    return corpo as T
  }
}
