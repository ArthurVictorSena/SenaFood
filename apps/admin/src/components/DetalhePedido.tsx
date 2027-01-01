import {
  formatarPreco,
  podeCancelar,
  PROXIMO_STATUS,
  STATUS_ANTERIOR,
  ROTULOS_PAGAMENTO,
  ROTULOS_STATUS,
  somenteDigitos,
  type Pedido,
} from '@senafood/shared'
import { Botao } from '@senafood/ui'
import { ArrowRight, MessageCircle, Phone, Undo2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ACAO_AVANCAR, COR_STATUS } from './aparenciaStatus'
import { formatarHora, tempoDecorrido } from './tempo'

type DetalhePedidoProps = {
  pedido: Pedido | null // null = gaveta fechada
  agora: Date
  ocupado: boolean
  onFechar: () => void
  onAvancar: (pedido: Pedido) => void
  onVoltar: (pedido: Pedido) => void
  onCancelar: (pedido: Pedido) => void
}

// Gaveta com todos os dados de um pedido. Aqui fica só a "moldura"
// (animação, fundo escuro, Esc); o conteúdo vem do ConteudoDetalhe.
export function DetalhePedido({
  pedido,
  agora,
  ocupado,
  onFechar,
  onAvancar,
  onVoltar,
  onCancelar,
}: DetalhePedidoProps) {
  const aberto = pedido !== null
  const botaoFecharRef = useRef<HTMLButtonElement>(null)

  // Enquanto aberta: Esc fecha, a página de trás não rola e o foco vai para o "fechar"
  useEffect(() => {
    if (!aberto) return

    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') onFechar()
    }

    document.addEventListener('keydown', aoApertarTecla)
    document.body.style.overflow = 'hidden'
    botaoFecharRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', aoApertarTecla)
      document.body.style.overflow = ''
    }
  }, [aberto, onFechar])

  return (
    // AnimatePresence deixa a gaveta terminar a animação de SAÍDA antes de
    // sumir da tela (sem ele, ela desapareceria de uma vez ao fechar).
    <AnimatePresence>
      {pedido && (
        <>
          <motion.div
            key="fundo"
            className="fixed inset-0 z-40 bg-stone-900/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onFechar}
          />

          <motion.aside
            key="gaveta"
            role="dialog"
            aria-modal="true"
            aria-label={`Pedido ${pedido.id}`}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-stone-200 px-5">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold text-stone-900">Pedido #{pedido.id}</h2>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_STATUS[pedido.status]}`}>
                  {ROTULOS_STATUS[pedido.status]}
                </span>
              </div>
              <button
                ref={botaoFecharRef}
                onClick={onFechar}
                className="rounded-full p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                aria-label="Fechar detalhes do pedido"
              >
                <X size={20} />
              </button>
            </div>

            {/* key={pedido.id}: se outro pedido for aberto, o React cria o conteúdo
                do ZERO, e o estado interno (como "confirmando cancelamento") não
                "vaza" de um pedido para o outro. */}
            <ConteudoDetalhe
              key={pedido.id}
              pedido={pedido}
              agora={agora}
              ocupado={ocupado}
              onAvancar={() => onAvancar(pedido)}
              onVoltar={() => onVoltar(pedido)}
              onCancelar={() => onCancelar(pedido)}
            />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

type ConteudoDetalheProps = {
  pedido: Pedido
  agora: Date
  ocupado: boolean
  onAvancar: () => void
  onVoltar: () => void
  onCancelar: () => void
}

function ConteudoDetalhe({ pedido, agora, ocupado, onAvancar, onVoltar, onCancelar }: ConteudoDetalheProps) {
  // Cancelar não tem volta, então pede confirmação: o primeiro clique só
  // mostra a pergunta, e o segundo clique (em "Sim, cancelar") cancela.
  const [confirmandoCancelamento, setConfirmandoCancelamento] = useState(false)

  const { cliente } = pedido
  const telefoneDigitos = somenteDigitos(cliente.telefone)
  const temProximo = PROXIMO_STATUS[pedido.status] !== null
  const anterior = STATUS_ANTERIOR[pedido.status] // null = não há para onde voltar
  const cancelavel = podeCancelar(pedido.status)

  return (
    <>
      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 text-sm">
        <p className="text-stone-500">
          Feito às {formatarHora(pedido.criadoEm)} ({tempoDecorrido(pedido.criadoEm, agora)})
        </p>

        {cliente.observacao && (
          <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-amber-900 ring-1 ring-amber-200">
            <span className="font-semibold">Observação: </span>
            {cliente.observacao}
          </p>
        )}

        <Secao titulo="Cliente">
          <p className="font-medium text-stone-900">{cliente.nome}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {/* "tel:" abre o discador no celular; o wa.me abre uma conversa no WhatsApp */}
            <a
              href={`tel:+55${telefoneDigitos}`}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-stone-700 ring-1 ring-stone-300 transition hover:bg-stone-50"
            >
              <Phone size={14} /> {cliente.telefone}
            </a>
            <a
              href={`https://wa.me/55${telefoneDigitos}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-green-700 ring-1 ring-green-300 transition hover:bg-green-50"
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
          </div>
        </Secao>

        <Secao titulo="Entrega">
          <p className="text-stone-700">
            {cliente.rua}, {cliente.numero}
            {cliente.complemento ? ` · ${cliente.complemento}` : ''}
            <br />
            {cliente.bairro} · {cliente.cidade} · CEP {cliente.cep}
          </p>
        </Secao>

        <Secao titulo="Pagamento na entrega">
          <p className="text-stone-700">
            {ROTULOS_PAGAMENTO[cliente.pagamento]}
            {cliente.trocoPara ? ` · levar troco para R$ ${cliente.trocoPara}` : ''}
          </p>
        </Secao>

        <Secao titulo="Itens">
          <ul className="space-y-2">
            {pedido.itens.map((item) => (
              <li key={item.produtoId} className="flex justify-between gap-3">
                <span className="text-stone-700">
                  <span className="font-semibold text-stone-900">{item.quantidade}×</span> {item.nome}
                </span>
                <span className="shrink-0 text-stone-700">
                  {formatarPreco(item.precoUnitarioCentavos * item.quantidade)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-stone-100 pt-3">
            <div className="flex justify-between">
              <dt className="text-stone-500">Subtotal</dt>
              <dd>{formatarPreco(pedido.subtotalCentavos)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-500">Taxa de entrega</dt>
              <dd>{formatarPreco(pedido.taxaEntregaCentavos)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-base font-semibold text-stone-900">
              <dt>Total</dt>
              <dd>{formatarPreco(pedido.totalCentavos)}</dd>
            </div>
          </dl>
        </Secao>
      </div>

      {/* ---------- Ações (somem quando não há nada a fazer, como num pedido cancelado) ---------- */}
      {(temProximo || anterior || cancelavel) && (
        <div className="shrink-0 space-y-2 border-t border-stone-200 px-5 py-4">
          {confirmandoCancelamento ? (
            <div className="space-y-3">
              <p className="text-sm text-stone-700">
                Cancelar o pedido #{pedido.id}? <span className="text-stone-500">Isso não pode ser desfeito.</span>
              </p>
              <div className="flex gap-2">
                <Botao variante="perigo" className="flex-1" onClick={onCancelar} disabled={ocupado}>
                  Sim, cancelar
                </Botao>
                <Botao variante="secundario" className="flex-1" onClick={() => setConfirmandoCancelamento(false)}>
                  Voltar
                </Botao>
              </div>
            </div>
          ) : (
            <>
              {temProximo && (
                <Botao className="w-full" onClick={onAvancar} disabled={ocupado}>
                  {ACAO_AVANCAR[pedido.status]}
                  <ArrowRight size={16} />
                </Botao>
              )}
              {/* Voltar fica só aqui na gaveta, e não no cartão, de propósito:
                  é uma correção, não o caminho normal. Precisar abrir o pedido
                  antes evita que alguém volte uma etapa sem querer. */}
              {anterior && (
                <Botao variante="secundario" className="w-full" onClick={onVoltar} disabled={ocupado}>
                  <Undo2 size={16} />
                  Voltar para "{ROTULOS_STATUS[anterior]}"
                </Botao>
              )}
              {cancelavel && (
                <button
                  onClick={() => setConfirmandoCancelamento(true)}
                  className="w-full rounded-lg py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                >
                  Cancelar pedido
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-stone-500 uppercase">{titulo}</h3>
      {children}
    </section>
  )
}
