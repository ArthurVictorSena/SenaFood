import { formatarPreco } from '@senafood/shared'
import { Bike, CalendarDays, Clock, Star, Wallet } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useFuncionamento } from '../hooks/useFuncionamento'
import type { Restaurante } from '../services/restaurante'

type Props = {
  restaurante: Restaurante
}

// Topo da página inicial: capa com foto e identidade do restaurante,
// seguida dos cartões de informação.
export function CapaRestaurante({ restaurante }: Props) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-4">
      {/* ---------- Capa ----------
          "relative" no container + "absolute" nas camadas de dentro:
          foto, degradê e texto ficam EMPILHADOS no mesmo espaço */}
      <div className="relative h-60 overflow-hidden rounded-2xl sm:h-72">
        <motion.img
          src={restaurante.capaUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          // Entrada sutil: a foto começa levemente ampliada e "assenta"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />

        {/* Degradê da esquerda (escuro) para a direita (transparente):
            garante leitura do texto branco sem esconder a comida */}
        <div className="absolute inset-0 bg-linear-to-r from-stone-950/90 via-stone-950/60 to-stone-950/10" />

        <motion.div
          className="absolute inset-0 flex items-end p-5 sm:p-8"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15, ease: 'easeOut' }}
        >
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-marca text-xl font-bold text-white shadow-lg ring-4 ring-white/15 sm:h-20 sm:w-20 sm:text-2xl">
              SF
            </div>

            <div className="text-white">
              <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">{restaurante.nome}</h1>
              <p className="mt-1 hidden max-w-md text-white/75 sm:block">{restaurante.slogan}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <StatusLoja />
                <span className="flex items-center gap-1 text-white/80">
                  <Star size={15} className="fill-amber-400 text-amber-400" />
                  <strong className="font-semibold text-white">
                    {restaurante.avaliacao.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}
                  </strong>
                  ({restaurante.totalAvaliacoes} avaliações)
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ---------- Cartões de informação ----------
          2 colunas no celular, 4 no computador */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CartaoInfo icone={<Clock size={18} />} titulo="Entrega em" valor={restaurante.tempoEntrega} />
        <CartaoInfo
          icone={<Bike size={18} />}
          titulo="Taxa de entrega"
          valor={`a partir de ${formatarPreco(restaurante.taxaEntregaMinimaCentavos)}`}
        />
        <CartaoInfo
          icone={<Wallet size={18} />}
          titulo="Pedido mínimo"
          valor={formatarPreco(restaurante.pedidoMinimoCentavos)}
        />
        <CartaoInfo icone={<CalendarDays size={18} />} titulo="Horário" valor={restaurante.horario} />
      </div>
    </section>
  )
}

// Selo "Aberto agora" / "Fechado · Abre hoje às 18h", calculado pelo horário de São Paulo.
// Cores pensadas para aparecer SOBRE a foto escura da capa.
function StatusLoja() {
  const { aberto, aviso } = useFuncionamento()

  return aberto ? (
    <span className="flex items-center gap-1.5 rounded-full bg-green-500/20 px-2.5 py-0.5 font-medium text-green-300">
      {/* animate-ping: um "pulso" discreto no ponto verde, indicando "ao vivo" */}
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
      </span>
      Aberto agora
    </span>
  ) : (
    <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-white/70">
      <span className="h-2 w-2 rounded-full bg-white/50" />
      Fechado · {aviso}
    </span>
  )
}

// ReactNode = "qualquer coisa que o React sabe desenhar" (texto, ícone, componente...)
function CartaoInfo({ icone, titulo, valor }: { icone: ReactNode; titulo: string; valor: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-stone-200">
      <div className="rounded-lg bg-marca-clara p-2 text-marca">{icone}</div>
      <div className="min-w-0">
        <p className="text-xs text-stone-500">{titulo}</p>
        <p className="text-sm font-medium text-stone-800">{valor}</p>
      </div>
    </div>
  )
}
