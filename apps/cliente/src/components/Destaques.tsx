import { formatarPreco, type Produto } from '@senafood/shared'
import { Flame, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useCarrinho } from '../store/carrinho'
import { ImagemProduto } from './ImagemProduto'

type Props = {
  produtos: Produto[]
}

// Vitrine "Mais pedidos": cards maiores, com a foto em cima.
// No celular vira uma fileira que rola para o lado; no computador, 3 colunas.
export function Destaques({ produtos }: Props) {
  const adicionar = useCarrinho((estado) => estado.adicionar)

  if (produtos.length === 0) return null

  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-stone-900">
        <Flame size={20} className="text-marca" />
        Mais pedidos
      </h2>

      {/* snap-x: ao rolar no celular, o card "encaixa" certinho na tela */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
        {produtos.map((produto, indice) => (
          <motion.article
            key={produto.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: indice * 0.06, ease: 'easeOut' }}
            className="group w-64 shrink-0 snap-start overflow-hidden rounded-xl bg-white ring-1 ring-stone-200 transition duration-200 hover:shadow-md sm:w-auto"
          >
            <div className="aspect-[4/3] overflow-hidden">
              {/* group-hover: quando o mouse passa no CARD, a foto dá um zoom leve */}
              <div className="h-full w-full transition duration-300 group-hover:scale-105">
                <ImagemProduto url={produto.imagemUrl} alt={produto.nome} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-stone-900">{produto.nome}</h3>
                <p className="text-sm text-stone-600">{formatarPreco(produto.precoCentavos)}</p>
              </div>
              <button
                onClick={() => adicionar(produto)}
                disabled={!produto.disponivel}
                className="shrink-0 rounded-full bg-marca p-2 text-white transition hover:bg-marca-escura disabled:opacity-40"
                aria-label={`Adicionar ${produto.nome} ao carrinho`}
              >
                <Plus size={18} />
              </button>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  )
}
