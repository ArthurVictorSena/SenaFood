import { formatarPreco, PROXIMO_STATUS, STATUS_ANTERIOR, type Pedido, type StatusPedido } from '@senafood/shared'
import { Bike, ChefHat, CircleAlert, Inbox, PackageCheck, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CartaoPedido } from '../components/CartaoPedido'
import { DetalhePedido } from '../components/DetalhePedido'
import { NumeroResumo } from '../components/NumeroResumo'
import { useAgora } from '../hooks/useAgora'
import { alterarStatus, listarPedidos, ouvirPedidos } from '../services/pedidos'

type Coluna = {
  titulo: string
  status: StatusPedido[]
  icone: ReactNode
}

// As colunas do quadro, na ordem do caminho do pedido.
// ENTREGUE e CANCELADO dividem a última coluna: os dois já "saíram da cozinha".
const COLUNAS: Coluna[] = [
  { titulo: 'Recebidos', status: ['RECEBIDO'], icone: <Inbox size={18} /> },
  { titulo: 'Em preparo', status: ['EM_PREPARO'], icone: <ChefHat size={18} /> },
  { titulo: 'Saiu para entrega', status: ['SAIU_PARA_ENTREGA'], icone: <Bike size={18} /> },
  { titulo: 'Finalizados', status: ['ENTREGUE', 'CANCELADO'], icone: <PackageCheck size={18} /> },
]

/** Ordena os pedidos de uma coluna. */
function ordenar(pedidos: Pedido[], coluna: Coluna): Pedido[] {
  const finalizados = coluna.status.includes('ENTREGUE')
  // Colunas ativas: o mais ANTIGO primeiro, porque é quem está esperando há mais tempo
  // (fila: primeiro a chegar, primeiro a sair). Finalizados: o mais recente primeiro.
  return [...pedidos].sort((a, b) =>
    finalizados ? b.criadoEm.localeCompare(a.criadoEm) : a.criadoEm.localeCompare(b.criadoEm),
  )
}

export function QuadroPedidos() {
  // undefined = carregando · Pedido[] = carregado
  const [pedidos, setPedidos] = useState<Pedido[] | undefined>(undefined)
  const [erro, setErro] = useState<string | null>(null)
  // Id do pedido que está sendo salvo agora (para desabilitar os botões dele)
  const [ocupadoId, setOcupadoId] = useState<number | null>(null)
  // Guardamos só o ID do pedido aberto na gaveta, não uma cópia do pedido:
  // assim, quando o status muda, a gaveta mostra o pedido atualizado da lista.
  const [selecionadoId, setSelecionadoId] = useState<number | null>(null)

  // true quando o canal com a API caiu (ela está desligada ou reiniciando)
  const [semConexao, setSemConexao] = useState(false)
  // Aumenta para "religar" o canal do zero (ver o useEffect abaixo)
  const [tentativa, setTentativa] = useState(0)

  const agora = useAgora()

  // Conta quantas mudanças de status já foram feitas nesta tela.
  // useRef guarda um valor que sobrevive aos redesenhos SEM redesenhar a tela
  // quando muda (diferente do useState). Serve só para a checagem abaixo.
  const mudancasRef = useRef(0)

  // ATUALIZAÇÃO NA HORA: o painel fica "na linha" com a API.
  // - Ao conectar (e ao RECONECTAR depois de uma queda), busca a lista inteira,
  //   para não perder nada que mudou enquanto estava desconectado.
  // - Depois disso, cada pedido novo ou mudança de status chega pelo canal,
  //   no mesmo instante, e só aquele pedido é trocado na lista.
  useEffect(() => {
    let cancelado = false
    let religar: ReturnType<typeof setTimeout> | undefined

    function recarregarLista() {
      const mudancasAntes = mudancasRef.current
      listarPedidos()
        .then((lista) => {
          if (cancelado) return
          // Se alguém mudou um status ENQUANTO esta busca viajava, a lista que
          // chegou pode estar velha (mostraria o pedido na coluna antiga).
          // Nesse caso, descarta e busca de novo.
          if (mudancasRef.current !== mudancasAntes) return recarregarLista()
          setPedidos(lista)
        })
        .catch(() => {
          if (!cancelado) setSemConexao(true)
        })
    }

    const fecharCanal = ouvirPedidos(
      // Um pedido mudou ou chegou: troca ele na lista (ou coloca, se for novo)
      (mudou) =>
        setPedidos((lista) => {
          if (!lista) return lista // a lista ainda não chegou; quando chegar, já virá com ele
          const jaExiste = lista.some((p) => p.id === mudou.id)
          return jaExiste ? lista.map((p) => (p.id === mudou.id ? mudou : p)) : [mudou, ...lista]
        }),
      (situacao) => {
        setSemConexao(situacao !== 'conectado')
        if (situacao === 'conectado') recarregarLista()
        // O navegador desistiu de reconectar sozinho: religamos o canal em 5 s
        if (situacao === 'encerrado') religar = setTimeout(() => setTentativa((t) => t + 1), 5000)
      },
    )

    // Limpeza: ao sair da página (ou ao religar), fecha o canal
    return () => {
      cancelado = true
      fecharCanal()
      clearTimeout(religar)
    }
  }, [tentativa])

  // useCallback "congela" a função entre um redesenho e outro.
  // Sem ele, a cada 30 s (quando o relógio muda) nasceria uma função nova,
  // o useEffect da gaveta acharia que algo mudou e roubaria o foco do teclado.
  const fecharDetalhe = useCallback(() => setSelecionadoId(null), [])

  async function mudarStatus(pedido: Pedido, novoStatus: StatusPedido) {
    setOcupadoId(pedido.id)
    setErro(null)
    mudancasRef.current += 1 // avisa o polling que uma mudança começou
    try {
      const atualizado = await alterarStatus(pedido.id, novoStatus)
      // Troca só o pedido alterado; os outros continuam iguais
      setPedidos((lista) => lista?.map((p) => (p.id === atualizado.id ? atualizado : p)))
    } catch (e) {
      // A API explica o motivo da recusa (ex.: "Não é possível mudar de ... para ...")
      setErro(e instanceof Error ? e.message : 'Não foi possível atualizar o pedido.')
    } finally {
      // "finally" roda dando certo ou errado: o botão sempre volta a funcionar
      setOcupadoId(null)
    }
  }

  function avancar(pedido: Pedido) {
    const proximo = PROXIMO_STATUS[pedido.status]
    if (proximo) mudarStatus(pedido, proximo)
  }

  // Corrige um clique errado: devolve o pedido para a etapa anterior
  function voltar(pedido: Pedido) {
    const anterior = STATUS_ANTERIOR[pedido.status]
    if (anterior) mudarStatus(pedido, anterior)
  }

  const selecionado = pedidos?.find((p) => p.id === selecionadoId) ?? null
  const emAndamento = pedidos?.filter((p) => PROXIMO_STATUS[p.status] !== null).length ?? 0
  const entregues = pedidos?.filter((p) => p.status === 'ENTREGUE') ?? []
  const faturamento = entregues.reduce((soma, p) => soma + p.totalCentavos, 0)

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      {/* ---------- Título e números do dia ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Pedidos</h1>
          <p className="mt-1 text-sm text-stone-500">
            Atualiza sozinho, na hora. Clique em um pedido para ver os detalhes.
          </p>
        </div>

        <dl className="flex flex-wrap gap-3 text-sm">
          <NumeroResumo rotulo="Em andamento" valor={String(emAndamento)} />
          <NumeroResumo rotulo="Entregues" valor={String(entregues.length)} />
          <NumeroResumo rotulo="Faturamento" valor={formatarPreco(faturamento)} />
        </dl>
      </div>

      {/* ---------- Aviso de conexão (some sozinho quando a API volta) ---------- */}
      {semConexao && (
        <div role="status" className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <CircleAlert size={18} className="mt-px shrink-0" />
          <p>
            Sem conexão com a API. {pedidos ? 'Os pedidos na tela podem estar desatualizados. ' : ''}
            Tentando reconectar... (ela está ligada? <code>npm run dev:api</code>)
          </p>
        </div>
      )}

      {/* ---------- Aviso de erro ---------- */}
      {erro && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
          <CircleAlert size={18} className="mt-px shrink-0" />
          <p className="flex-1">{erro}</p>
          <button onClick={() => setErro(null)} className="rounded p-0.5 hover:bg-red-100" aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      )}

      {/* ---------- Quadro ----------
          No celular, as colunas ficam lado a lado e a pessoa arrasta para o lado
          (overflow-x-auto + snap "encaixa" cada coluna). Em telas grandes (xl),
          viram uma grade com as 4 colunas visíveis ao mesmo tempo. */}
      <div className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 xl:mx-0 xl:grid xl:grid-cols-4 xl:overflow-visible xl:px-0">
        {COLUNAS.map((coluna) => {
          const daColuna = ordenar(pedidos?.filter((p) => coluna.status.includes(p.status)) ?? [], coluna)

          return (
            <section
              key={coluna.titulo}
              aria-label={coluna.titulo}
              className="w-[85vw] max-w-sm shrink-0 snap-start rounded-2xl bg-stone-100 p-3 xl:w-auto xl:max-w-none"
            >
              <h2 className="flex items-center gap-2 px-1 pb-3 font-semibold text-stone-700">
                {coluna.icone}
                {coluna.titulo}
                <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-medium text-stone-600 ring-1 ring-stone-200">
                  {pedidos ? daColuna.length : '–'}
                </span>
              </h2>

              {pedidos === undefined ? (
                // Carregando: blocos cinza piscando no lugar dos cartões
                <div className="space-y-3">
                  <div className="h-36 animate-pulse rounded-xl bg-stone-200/80" />
                  <div className="h-36 animate-pulse rounded-xl bg-stone-200/80" />
                </div>
              ) : daColuna.length === 0 ? (
                <p className="rounded-xl border-2 border-dashed border-stone-200 px-4 py-8 text-center text-sm text-stone-400">
                  Nenhum pedido aqui
                </p>
              ) : (
                <ul className="space-y-3">
                  {daColuna.map((pedido) => (
                    <CartaoPedido
                      key={pedido.id}
                      pedido={pedido}
                      agora={agora}
                      ocupado={ocupadoId === pedido.id}
                      onAbrir={() => setSelecionadoId(pedido.id)}
                      onAvancar={() => avancar(pedido)}
                    />
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>

      <DetalhePedido
        pedido={selecionado}
        agora={agora}
        ocupado={selecionado !== null && ocupadoId === selecionado.id}
        onFechar={fecharDetalhe}
        onAvancar={avancar}
        onVoltar={voltar}
        onCancelar={(pedido) => mudarStatus(pedido, 'CANCELADO')}
      />
    </div>
  )
}
