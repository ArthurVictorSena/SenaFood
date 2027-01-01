import { formatarPreco, PROXIMO_STATUS, ROTULOS_PAGAMENTO, type Pedido } from '@senafood/shared'
import { Botao } from '@senafood/ui'
import { ArrowRight, Clock, MapPin, MessageSquareText } from 'lucide-react'
import { motion } from 'motion/react'
import { ACAO_AVANCAR, COR_STATUS } from './aparenciaStatus'
import { minutosDesde, tempoDecorrido } from './tempo'

// Pedido ativo há mais tempo que isso ganha destaque em âmbar ("está demorando")
const MINUTOS_ALERTA = 30

type CartaoPedidoProps = {
  pedido: Pedido
  agora: Date
  ocupado: boolean // true enquanto a mudança de status está sendo salva
  onAbrir: () => void
  onAvancar: () => void
}

export function CartaoPedido({ pedido, agora, ocupado, onAbrir, onAvancar }: CartaoPedidoProps) {
  const proximo = PROXIMO_STATUS[pedido.status]
  const finalizado = proximo === null
  const atrasado = !finalizado && minutosDesde(pedido.criadoEm, agora) >= MINUTOS_ALERTA
  const resumoItens = pedido.itens.map((item) => `${item.quantidade}× ${item.nome}`).join(' · ')

  return (
    // layoutId: um "nome" fixo para este cartão. Quando ele muda de coluna,
    // o Motion percebe que é o MESMO cartão e o desliza até a nova posição,
    // em vez de sumir de um lugar e aparecer do nada no outro.
    <motion.li
      layoutId={`pedido-${pedido.id}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`relative rounded-xl bg-white p-4 ring-1 transition-shadow duration-200 hover:shadow-md ${
        pedido.status === 'RECEBIDO' ? 'ring-marca/40' : 'ring-stone-200'
      } ${finalizado ? 'opacity-75' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {/* O cartão inteiro é clicável sem colocar um botão dentro de outro:
              este botão tem uma "camada" invisível (after:absolute after:inset-0)
              que cobre o cartão todo. O botão de avançar fica por cima (z-10). */}
          <button
            onClick={onAbrir}
            className="text-left font-semibold text-stone-900 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-marca"
          >
            #{pedido.id} · {pedido.cliente.nome}
          </button>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-stone-500">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">{pedido.cliente.bairro}</span>
          </p>
        </div>

        <span
          className={`flex shrink-0 items-center gap-1 text-xs ${atrasado ? 'font-semibold text-amber-700' : 'text-stone-500'}`}
          title={atrasado ? 'Pedido aberto há mais de 30 minutos' : undefined}
        >
          <Clock size={13} />
          {tempoDecorrido(pedido.criadoEm, agora)}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-stone-700">{resumoItens}</p>

      {pedido.cliente.observacao && (
        <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
          <MessageSquareText size={13} className="mt-px shrink-0" />
          <span className="line-clamp-2">{pedido.cliente.observacao}</span>
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-stone-100 pt-3">
        <div className="text-sm">
          <span className="font-semibold text-stone-900">{formatarPreco(pedido.totalCentavos)}</span>
          <span className="text-stone-500"> · {ROTULOS_PAGAMENTO[pedido.cliente.pagamento]}</span>
        </div>

        {finalizado ? (
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_STATUS[pedido.status]}`}>
            {pedido.status === 'ENTREGUE' ? 'Entregue' : 'Cancelado'}
          </span>
        ) : (
          <Botao tamanho="sm" className="relative z-10 shrink-0" onClick={onAvancar} disabled={ocupado}>
            {ACAO_AVANCAR[pedido.status]}
            <ArrowRight size={15} />
          </Botao>
        )}
      </div>
    </motion.li>
  )
}
