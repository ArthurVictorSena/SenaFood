import type { AlteracaoProduto, Cardapio, Produto } from '@senafood/shared'
import { CircleAlert, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { EditarProduto } from '../components/EditarProduto'
import { LinhaProduto } from '../components/LinhaProduto'
import { NumeroResumo } from '../components/NumeroResumo'
import { alterarProduto, buscarCardapio, ouvirCardapio } from '../services/cardapio'

// =============================================================
// CARDÁPIO DO PAINEL — pausar produtos esgotados e editar
// nome, descrição e preço. Tudo que muda aqui aparece NA HORA no
// site do cliente (a API avisa pelo canal /cardapio/eventos).
// =============================================================

export function GerenciarCardapio() {
  // undefined = carregando · Cardapio = carregado
  const [cardapio, setCardapio] = useState<Cardapio | undefined>(undefined)
  const [erro, setErro] = useState<string | null>(null)
  // Id do produto que está sendo salvo agora (para desabilitar o interruptor dele)
  const [ocupadoId, setOcupadoId] = useState<number | null>(null)
  // Como no quadro de pedidos, guardamos só o ID do produto aberto na gaveta
  const [editandoId, setEditandoId] = useState<number | null>(null)

  const [semConexao, setSemConexao] = useState(false)
  const [tentativa, setTentativa] = useState(0)

  // Conta as mudanças que aconteceram (feitas aqui ou avisadas pela API).
  // Se o número mudar durante uma busca do cardápio inteiro, a resposta
  // pode estar velha e é descartada (mesma ideia do quadro de pedidos).
  const mudancasRef = useRef(0)

  /** Troca um produto na lista pela versão nova, sem mexer nos outros */
  const trocarProduto = useCallback((novo: Produto) => {
    mudancasRef.current += 1
    setCardapio((atual) =>
      atual && { ...atual, produtos: atual.produtos.map((p) => (p.id === novo.id ? novo : p)) },
    )
  }, [])

  // ATUALIZAÇÃO NA HORA: ao (re)conectar, busca o cardápio inteiro;
  // depois disso, cada produto editado (aqui ou em outro painel) chega pelo canal.
  useEffect(() => {
    let cancelado = false
    let religar: ReturnType<typeof setTimeout> | undefined

    function recarregar() {
      const mudancasAntes = mudancasRef.current
      buscarCardapio()
        .then((dados) => {
          if (cancelado) return
          if (mudancasRef.current !== mudancasAntes) return recarregar()
          setCardapio(dados)
        })
        .catch(() => {
          if (!cancelado) setSemConexao(true)
        })
    }

    const fecharCanal = ouvirCardapio(trocarProduto, (situacao) => {
      setSemConexao(situacao !== 'conectado')
      if (situacao === 'conectado') recarregar()
      if (situacao === 'encerrado') religar = setTimeout(() => setTentativa((t) => t + 1), 5000)
    })

    return () => {
      cancelado = true
      fecharCanal()
      clearTimeout(religar)
    }
  }, [tentativa, trocarProduto])

  const fecharEdicao = useCallback(() => setEditandoId(null), [])

  /** Envia as mudanças para a API. Se ela recusar, o erro "sobe" para quem chamou. */
  async function salvar(produto: Produto, mudancas: AlteracaoProduto) {
    setOcupadoId(produto.id)
    try {
      trocarProduto(await alterarProduto(produto.id, mudancas))
    } finally {
      setOcupadoId(null)
    }
  }

  // O interruptor: Disponível ↔ Esgotado
  async function alternarDisponivel(produto: Produto) {
    setErro(null)
    try {
      await salvar(produto, { disponivel: !produto.disponivel })
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível atualizar o produto.')
    }
  }

  const editando = cardapio?.produtos.find((p) => p.id === editandoId) ?? null
  const esgotados = cardapio?.produtos.filter((p) => !p.disponivel).length ?? 0

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      {/* ---------- Título e números ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Cardápio</h1>
          <p className="mt-1 text-sm text-stone-500">
            Pause o que acabou e ajuste preços. O site do cliente atualiza na hora.
          </p>
        </div>

        <dl className="flex flex-wrap gap-3 text-sm">
          <NumeroResumo rotulo="Produtos" valor={cardapio ? String(cardapio.produtos.length) : '–'} />
          <NumeroResumo rotulo="Esgotados" valor={cardapio ? String(esgotados) : '–'} />
        </dl>
      </div>

      {/* ---------- Avisos ---------- */}
      {semConexao && (
        <div role="status" className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <CircleAlert size={18} className="mt-px shrink-0" />
          <p>
            Sem conexão com a API. {cardapio ? 'O cardápio na tela pode estar desatualizado. ' : ''}
            Tentando reconectar... (ela está ligada? <code>npm run dev:api</code>)
          </p>
        </div>
      )}

      {erro && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
          <CircleAlert size={18} className="mt-px shrink-0" />
          <p className="flex-1">{erro}</p>
          <button onClick={() => setErro(null)} className="rounded p-0.5 hover:bg-red-100" aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      )}

      {/* ---------- Lista por categoria ---------- */}
      {/* Sem max-w: a lista ocupa toda a largura da tela, como o quadro de pedidos */}
      <div className="mt-8 space-y-10">
        {cardapio === undefined ? (
          // Carregando: blocos cinza piscando no lugar das categorias
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-stone-200/70" />
            ))}
          </div>
        ) : (
          [...cardapio.categorias]
            .sort((a, b) => a.ordem - b.ordem)
            .map((categoria) => {
              const produtos = cardapio.produtos.filter((p) => p.categoriaId === categoria.id)
              if (produtos.length === 0) return null

              return (
                <section key={categoria.id} aria-labelledby={`categoria-${categoria.id}`}>
                  <h2 id={`categoria-${categoria.id}`} className="mb-3 text-lg font-semibold text-stone-700">
                    {categoria.nome}
                  </h2>
                  {/* divide-y: uma linha fina entre cada produto */}
                  <ul className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-200">
                    {produtos.map((produto) => (
                      <LinhaProduto
                        key={produto.id}
                        produto={produto}
                        ocupado={ocupadoId === produto.id}
                        onAlternarDisponivel={() => alternarDisponivel(produto)}
                        onEditar={() => setEditandoId(produto.id)}
                      />
                    ))}
                  </ul>
                </section>
              )
            })
        )}
      </div>

      <EditarProduto produto={editando} onFechar={fecharEdicao} onSalvar={salvar} />
    </div>
  )
}
