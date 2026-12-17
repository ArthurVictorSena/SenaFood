import { formatarPreco, type Produto } from '@senafood/shared'
import { Botao } from '@senafood/ui'
import { Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useCarrinho } from '../store/carrinho'
import { ImagemProduto } from './ImagemProduto'

type Props = {
  produto: Produto
  indice: number // posição na lista, usada para escalonar a animação de entrada
}

export function CardProduto({ produto, indice }: Props) {
  // Pega só a função "adicionar" do carrinho
  const adicionar = useCarrinho((estado) => estado.adicionar)

  return (
    <motion.article
      // Cada card aparece um pouquinho depois do anterior (efeito "cascata").
      // Math.min limita o atraso: com 50 produtos, o último não demora 2s para surgir.
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(indice * 0.04, 0.3), ease: 'easeOut' }}
      className={`flex gap-4 rounded-xl bg-white p-4 ring-1 ring-stone-200 transition duration-200 hover:shadow-md hover:ring-stone-300 ${
        produto.disponivel ? '' : 'opacity-60'
      }`}
    >
      {/* Texto à esquerda: flex-1 faz ocupar todo o espaço que sobrar */}
      <div className="flex flex-1 flex-col">
        <h3 className="font-semibold text-stone-900">{produto.nome}</h3>
        {/* line-clamp-2: descrições longas são cortadas em 2 linhas com "..." */}
        <p className="mt-1 line-clamp-2 text-sm text-stone-500">{produto.descricao}</p>

        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-semibold text-stone-900">{formatarPreco(produto.precoCentavos)}</span>

          {produto.disponivel ? (
            <Botao tamanho="sm" onClick={() => adicionar(produto)}>
              <Plus size={16} />
              Adicionar
            </Botao>
          ) : (
            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-500">Esgotado</span>
          )}
        </div>
      </div>

      {/* Imagem à direita, tamanho fixo e quadrado */}
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg sm:h-28 sm:w-28">
        <ImagemProduto url={produto.imagemUrl} alt={produto.nome} />
      </div>
    </motion.article>
  )
}
