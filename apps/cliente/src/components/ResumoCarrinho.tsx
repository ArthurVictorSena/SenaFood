import { ShoppingBag } from 'lucide-react'
import { contarItens, useCarrinho } from '../store/carrinho'
import { ConteudoCarrinho } from './ConteudoCarrinho'

// Carrinho em formato de coluna, ao lado do cardápio (só em telas grandes).
// "sticky top-20": acompanha a rolagem e fica sempre visível.
// max-h: nunca fica mais alto que a tela; se tiver muitos itens, a lista rola por dentro.
export function ResumoCarrinho() {
  const totalItens = useCarrinho((estado) => contarItens(estado.itens))

  return (
    <div className="sticky top-20 flex max-h-[calc(100vh-6rem)] flex-col overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
      <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-5 py-4">
        <h2 className="flex items-center gap-2 font-semibold text-stone-900">
          <ShoppingBag size={18} className="text-marca" />
          Seu pedido
        </h2>
        {totalItens > 0 && (
          <span className="text-sm text-stone-500">
            {totalItens} {totalItens === 1 ? 'item' : 'itens'}
          </span>
        )}
      </div>

      <ConteudoCarrinho />
    </div>
  )
}
