import { formatarPreco } from '@senafood/shared'
import { Botao } from '@senafood/ui'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useNavigate } from 'react-router'
import { restaurante } from '../services/restaurante'
import { calcularSubtotal, itensEsgotados, useCarrinho, type ItemCarrinho } from '../store/carrinho'
import { AvisoEsgotados } from './AvisoEsgotados'
import { ImagemProduto } from './ImagemProduto'

// =============================================================
// O "miolo" do carrinho: lista de itens + total + botões.
// É usado em DOIS lugares, cada um com sua "moldura":
//   - CarrinhoLateral: gaveta que desliza (celular)
//   - ResumoCarrinho: coluna fixa ao lado do cardápio (computador)
// Escrevendo o miolo uma vez só, qualquer melhoria vale para os dois.
// =============================================================

type Props = {
  // Opcional: se for passado, o carrinho vazio mostra um botão "Ver cardápio"
  onVoltarAoCardapio?: () => void
}

export function ConteudoCarrinho({ onVoltarAoCardapio }: Props) {
  const itens = useCarrinho((estado) => estado.itens)
  const limpar = useCarrinho((estado) => estado.limpar)
  const fechar = useCarrinho((estado) => estado.fechar)
  const navigate = useNavigate() // permite mudar de página pelo código

  function irParaCheckout() {
    fechar() // se estiver na gaveta, fecha antes de mudar de página
    navigate('/checkout')
  }

  if (itens.length === 0) {
    return <CarrinhoVazio onVoltar={onVoltarAoCardapio} />
  }

  const subtotal = calcularSubtotal(itens)
  const faltaParaMinimo = restaurante.pedidoMinimoCentavos - subtotal
  // Produtos que esgotaram DEPOIS de entrar no carrinho (o painel pausou):
  // a API recusaria o pedido, então o botão fica bloqueado até remover
  const esgotados = itensEsgotados(itens)

  return (
    <>
      {/* ---------- Lista de itens (rola se for grande) ---------- */}
      <ul className="flex-1 divide-y divide-stone-100 overflow-y-auto px-5">
        {/* AnimatePresence aqui anima a SAÍDA de cada item removido */}
        <AnimatePresence initial={false}>
          {itens.map((item) => (
            <LinhaItem key={item.produto.id} item={item} />
          ))}
        </AnimatePresence>
      </ul>

      {/* ---------- Rodapé com total ---------- */}
      <div className="shrink-0 space-y-3 border-t border-stone-200 px-5 py-4">
        <div className="flex items-center justify-between">
          <span className="text-stone-600">Subtotal</span>
          <span className="text-lg font-semibold text-stone-900">{formatarPreco(subtotal)}</span>
        </div>

        {/* Regra do pedido mínimo: a página promete R$ 20,00, então o carrinho avisa */}
        {faltaParaMinimo > 0 ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Faltam <strong>{formatarPreco(faltaParaMinimo)}</strong> para o pedido mínimo de{' '}
            {formatarPreco(restaurante.pedidoMinimoCentavos)}.
          </p>
        ) : (
          <p className="text-xs text-stone-500">A taxa de entrega é calculada no próximo passo.</p>
        )}

        {esgotados.length > 0 && <AvisoEsgotados esgotados={esgotados} />}

        {/* Bloqueado enquanto não atingir o pedido mínimo ou tiver item esgotado */}
        <Botao className="w-full" disabled={faltaParaMinimo > 0 || esgotados.length > 0} onClick={irParaCheckout}>
          Finalizar pedido
        </Botao>
        <button
          onClick={limpar}
          className="w-full text-center text-sm text-stone-500 transition hover:text-red-600"
        >
          Limpar carrinho
        </button>
      </div>
    </>
  )
}

// Uma linha do carrinho: foto, nome, preço e os botões de quantidade
function LinhaItem({ item }: { item: ItemCarrinho }) {
  const aumentar = useCarrinho((estado) => estado.aumentar)
  const diminuir = useCarrinho((estado) => estado.diminuir)
  const remover = useCarrinho((estado) => estado.remover)
  const { produto, quantidade } = item
  const esgotado = !produto.disponivel

  return (
    <motion.li
      // layout: quando um item some, os de baixo "sobem" suavemente em vez de pular
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.2 }}
      className="flex gap-3 py-4"
    >
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg">
        <ImagemProduto url={produto.imagemUrl} alt={produto.nome} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-2">
          <span className="font-medium text-stone-900">{produto.nome}</span>
          <span className="shrink-0 font-medium text-stone-900">
            {formatarPreco(produto.precoCentavos * quantidade)}
          </span>
        </div>
        {esgotado ? (
          <span className="w-fit rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
            Esgotado
          </span>
        ) : (
          <span className="text-sm text-stone-500">{formatarPreco(produto.precoCentavos)} cada</span>
        )}

        <div className="mt-2 flex items-center justify-between gap-2">
          {/* Controle de quantidade: − 2 + */}
          <div className="flex w-fit items-center gap-1 rounded-lg ring-1 ring-stone-200">
            <button
              onClick={() => diminuir(produto.id)}
              className="rounded-l-lg p-1.5 text-stone-600 transition hover:bg-stone-100"
              // Com 1 unidade, o "−" vira lixeira: deixa claro que o item vai sair
              aria-label={quantidade === 1 ? `Remover ${produto.nome}` : `Diminuir ${produto.nome}`}
            >
              {quantidade === 1 ? <Trash2 size={16} /> : <Minus size={16} />}
            </button>
            <span className="min-w-6 text-center text-sm font-medium" aria-live="polite">
              {quantidade}
            </span>
            <button
              onClick={() => aumentar(produto.id)}
              disabled={esgotado} // não dá para pedir mais de algo que acabou
              className="rounded-r-lg p-1.5 text-stone-600 transition hover:bg-stone-100 disabled:opacity-40 disabled:hover:bg-transparent"
              aria-label={`Aumentar ${produto.nome}`}
            >
              <Plus size={16} />
            </button>
          </div>

          {/* Remove o item inteiro de uma vez, qualquer que seja a quantidade.
              Cor discreta (cinza) que só fica vermelha no hover: a ação existe,
              mas não "grita" na tela nem convida a cliques acidentais. */}
          <button
            onClick={() => remover(produto.id)}
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-stone-400 transition hover:bg-red-50 hover:text-red-600"
            aria-label={`Remover ${produto.nome} do carrinho`}
          >
            <Trash2 size={14} />
            Remover
          </button>
        </div>
      </div>
    </motion.li>
  )
}

function CarrinhoVazio({ onVoltar }: { onVoltar?: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-10 text-center">
      <div className="rounded-full bg-marca-clara p-4 text-marca">
        <ShoppingBag size={28} />
      </div>
      <p className="font-medium text-stone-900">Seu carrinho está vazio</p>
      <p className="text-sm text-stone-500">Que tal começar por um dos nossos burgers?</p>
      {onVoltar && (
        <Botao variante="secundario" tamanho="sm" onClick={onVoltar} className="mt-2">
          Ver cardápio
        </Botao>
      )}
    </div>
  )
}
