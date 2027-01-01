import { formatarPreco } from '@senafood/shared'
import { Clock, ShoppingBag } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { useFuncionamento } from '../hooks/useFuncionamento'
import { restaurante } from '../services/restaurante'
import { calcularSubtotal, contarItens, useCarrinho } from '../store/carrinho'
import { CampoBusca } from './CampoBusca'

export function Cabecalho() {
  // Lê só o que precisa do carrinho. Quando esses valores mudarem,
  // este componente (e só ele) é redesenhado.
  const totalItens = useCarrinho((estado) => contarItens(estado.itens))
  const subtotal = useCarrinho((estado) => calcularSubtotal(estado.itens))
  const abrirCarrinho = useCarrinho((estado) => estado.abrir)
  // Aberto ou fechado AGORA, pelo horário de funcionamento (se atualiza sozinho)
  const funcionamento = useFuncionamento()

  return (
    // sticky + top-0: o cabeçalho "gruda" no topo ao rolar a página.
    // bg-white/90 + backdrop-blur: fundo levemente transparente e desfocado.
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 lg:gap-8">
        {/* ---------- Logo (volta para o início) ---------- */}
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-marca text-xs font-bold text-white">
            SF
          </span>
          <span className="text-lg font-bold tracking-tight text-stone-900">
            Sena<span className="text-marca">Food</span>
          </span>
        </Link>

        {/* ---------- Busca: ocupa o meio (flex-1). No celular ela aparece no cardápio ---------- */}
        <CampoBusca className="hidden max-w-xl flex-1 sm:block" />

        {/* ---------- Lado direito (ml-auto empurra para a direita) ---------- */}
        <div className="ml-auto flex items-center gap-5">
          {/* Status e tempo: só em telas grandes, onde sobra espaço */}
          <div className="hidden items-center gap-4 text-sm text-stone-600 xl:flex">
            <span className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${funcionamento.aberto ? 'bg-green-500' : 'bg-stone-400'}`} />
              {/* title: ao passar o mouse, mostra quando abre (ou até quando fica aberto) */}
              <span title={funcionamento.aviso}>{funcionamento.aberto ? 'Aberto' : 'Fechado'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Clock size={15} /> {restaurante.tempoEntrega}
            </span>
          </div>

          <button
            onClick={abrirCarrinho}
            className={`relative flex items-center gap-2 rounded-full transition duration-200 ${
              totalItens > 0
                ? 'bg-marca py-2 pr-4 pl-3 text-white hover:bg-marca-escura'
                : 'p-2.5 text-stone-700 hover:bg-stone-100'
            }`}
            aria-label={`Carrinho com ${totalItens} itens`}
          >
            <ShoppingBag size={20} />

            {/* Com itens no carrinho, o botão mostra o valor: a pessoa sabe
                quanto já gastou sem precisar abrir nada */}
            {totalItens > 0 && <span className="text-sm font-semibold">{formatarPreco(subtotal)}</span>}

            {/* AnimatePresence permite animar a ENTRADA e a SAÍDA do contador.
                A "key" muda junto com o número: cada número novo entra com um
                pequeno "pulo", avisando a pessoa que o item foi adicionado. */}
            <AnimatePresence>
              {totalItens > 0 && (
                <motion.span
                  key={totalItens}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-stone-900 px-1 text-xs font-semibold text-white ring-2 ring-white"
                >
                  {totalItens}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </header>
  )
}
