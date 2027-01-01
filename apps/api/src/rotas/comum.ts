import type { Context } from 'hono'
import { streamSSE } from 'hono/streaming'
import type { Sino } from '../dados/avisos.ts'
import { ErroDeNegocio } from '../regras/erros.ts'

// =============================================================
// PEÇAS USADAS POR MAIS DE UM GRUPO DE ROTAS (pedidos e cardápio)
// =============================================================

/** Lê o corpo da requisição como JSON. Se não for JSON válido, recusa com 400. */
export async function lerCorpo(c: Context): Promise<unknown> {
  try {
    return await c.req.json()
  } catch {
    throw new ErroDeNegocio('O corpo da requisição precisa ser um JSON válido.', 400)
  }
}

/** Lê o ":id" do endereço como número inteiro (/pedidos/1009 → 1009). Se não for, recusa com 400. */
export function idDoEndereco(c: Context, oQue: string): number {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id)) throw new ErroDeNegocio(`Número de ${oQue} inválido.`, 400)
  return id
}

type OpcoesCanal<T> = {
  sino: Sino<T> // de qual "sino" vêm os avisos (pedidos ou produtos)
  evento: string // nome do aviso que o navegador escuta ('pedido', 'produto')
  filtro?: (valor: T) => boolean // quais mudanças interessam a este navegador (padrão: todas)
  inicial?: T // enviado logo ao conectar
}

/**
 * Abre um "canal de avisos" com o navegador (Server-Sent Events, SSE).
 *
 * Normalmente o navegador pergunta e a API responde, e a conversa acaba.
 * Aqui a resposta NÃO acaba: a conexão fica aberta, e a API escreve nela
 * um aviso cada vez que o sino toca. É como deixar o telefone na linha
 * com a cozinha em vez de ligar a cada 5 minutos.
 *
 * "inicial" cobre o que mudou enquanto a conexão estava caída, se o
 * navegador estiver reconectando.
 */
export function abrirCanal<T>(c: Context, { sino, evento, filtro = () => true, inicial }: OpcoesCanal<T>) {
  return streamSSE(c, async (canal) => {
    async function enviar(valor: T) {
      // "event" dá nome ao aviso; "data" é o conteúdo (texto, por isso o JSON.stringify).
      // retry: se a conexão cair, o navegador tenta reconectar depois de 3 s.
      await canal.writeSSE({ event: evento, data: JSON.stringify(valor), retry: 3000 })
    }

    // Se inscreve no sino: cada mudança que passar no filtro vai para o navegador
    const pararDeOuvir = sino.ouvir((valor) => {
      if (filtro(valor)) enviar(valor).catch(() => {})
    })
    // Quando o navegador fecha a página, a conexão é abortada: para de ouvir
    // (sem isso, a lista de ouvintes cresceria para sempre: "vazamento de memória")
    canal.onAbort(pararDeOuvir)

    if (inicial !== undefined) await enviar(inicial)

    // Mantém a conexão viva: a cada 25 s manda um "ping" vazio. Conexões
    // totalmente paradas costumam ser cortadas por proxies e roteadores.
    while (!canal.aborted) {
      await canal.sleep(25_000)
      if (canal.aborted) break
      try {
        await canal.writeSSE({ event: 'ping', data: '' })
      } catch {
        break // não deu para escrever: a conexão já caiu
      }
    }
    pararDeOuvir()
  })
}
