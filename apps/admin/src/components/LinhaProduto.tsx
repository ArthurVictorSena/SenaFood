import { formatarPreco, type Produto } from '@senafood/shared'
import { Pencil } from 'lucide-react'
import { MiniaturaProduto } from './MiniaturaProduto'

type LinhaProdutoProps = {
  produto: Produto
  ocupado: boolean // true enquanto uma mudança deste produto está sendo salva
  onAlternarDisponivel: () => void
  onEditar: () => void
}

// Uma linha da lista do cardápio: foto, nome, preço, interruptor
// "Disponível/Esgotado" e o botão de editar.
export function LinhaProduto({ produto, ocupado, onAlternarDisponivel, onEditar }: LinhaProdutoProps) {
  const { disponivel } = produto

  return (
    <li className="flex items-center gap-3 px-4 py-4 sm:gap-5 sm:px-6 sm:py-5">
      {/* Esgotado: foto e textos ficam apagados, como no site do cliente */}
      <div className={`flex min-w-0 flex-1 items-center gap-3 transition-opacity duration-200 sm:gap-5 ${disponivel ? '' : 'opacity-50'}`}>
        <MiniaturaProduto url={produto.imagemUrl} alt={produto.nome} tamanho="grande" />

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-stone-900 sm:text-lg">{produto.nome}</p>
          {/* line-clamp-2: até 2 linhas; só corta com "..." se passar disso */}
          <p className="mt-0.5 line-clamp-2 text-sm text-stone-500 sm:text-base">{produto.descricao}</p>
        </div>

        <span className="shrink-0 font-semibold text-stone-900 tabular-nums sm:text-lg">{formatarPreco(produto.precoCentavos)}</span>
      </div>

      <Interruptor
        ligado={disponivel}
        desabilitado={ocupado}
        rotulo={`${produto.nome} disponível para venda`}
        onAlternar={onAlternarDisponivel}
      />

      <button
        onClick={onEditar}
        className="shrink-0 rounded-lg p-2.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
        aria-label={`Editar ${produto.nome}`}
      >
        <Pencil size={20} />
      </button>
    </li>
  )
}

type InterruptorProps = {
  ligado: boolean
  desabilitado: boolean
  rotulo: string // lido pelos leitores de tela ("Coca-Cola Lata disponível para venda")
  onAlternar: () => void
}

// Interruptor liga/desliga. role="switch" + aria-checked fazem o leitor de
// tela anunciar "ligado/desligado", como num interruptor de verdade.
function Interruptor({ ligado, desabilitado, rotulo, onAlternar }: InterruptorProps) {
  return (
    <button
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      disabled={desabilitado}
      onClick={onAlternar}
      className="flex shrink-0 items-center gap-2 rounded-full py-1 text-sm disabled:cursor-wait disabled:opacity-60"
    >
      {/* O "trilho" muda de cor e a "bolinha" desliza de um lado para o outro */}
      <span
        className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${ligado ? 'bg-emerald-500' : 'bg-stone-300'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${ligado ? 'translate-x-5' : ''}`}
        />
      </span>
      {/* O texto ao lado some no celular, para caber na linha */}
      <span className={`hidden w-20 text-left font-medium sm:inline ${ligado ? 'text-emerald-700' : 'text-stone-500'}`}>
        {ligado ? 'Disponível' : 'Esgotado'}
      </span>
    </button>
  )
}
