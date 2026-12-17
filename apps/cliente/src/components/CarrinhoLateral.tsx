import { X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { useCarrinho } from '../store/carrinho'
import { ConteudoCarrinho } from './ConteudoCarrinho'

// Gaveta que desliza da direita com o carrinho.
// Aqui fica só a "moldura" (animação, fundo escuro, fechar);
// o conteúdo vem do ConteudoCarrinho, compartilhado com a coluna lateral.
export function CarrinhoLateral() {
  const aberto = useCarrinho((estado) => estado.aberto)
  const fechar = useCarrinho((estado) => estado.fechar)

  // useRef guarda uma referência a um elemento da tela, aqui o botão "fechar",
  // para podermos colocar o foco nele quando o carrinho abrir.
  const botaoFecharRef = useRef<HTMLButtonElement>(null)

  // Enquanto o carrinho estiver aberto:
  // - a tecla Esc fecha o carrinho
  // - a página de trás não rola (só o carrinho rola)
  // - o foco do teclado vai para dentro do carrinho (acessibilidade)
  useEffect(() => {
    if (!aberto) return

    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') fechar()
    }

    document.addEventListener('keydown', aoApertarTecla)
    document.body.style.overflow = 'hidden'
    botaoFecharRef.current?.focus()

    // A função devolvida é a "limpeza": roda quando o carrinho fecha,
    // desfazendo tudo o que foi feito acima.
    return () => {
      document.removeEventListener('keydown', aoApertarTecla)
      document.body.style.overflow = ''
    }
  }, [aberto, fechar])

  return (
    <AnimatePresence>
      {aberto && (
        <>
          {/* Fundo escurecido: clicar fora do carrinho também fecha */}
          <motion.div
            key="fundo"
            className="fixed inset-0 z-40 bg-stone-900/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={fechar}
          />

          {/* A gaveta: começa fora da tela (x: 100%) e desliza até a posição 0 */}
          <motion.aside
            key="gaveta"
            role="dialog"
            aria-modal="true"
            aria-label="Carrinho"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-stone-200 px-5">
              <h2 className="text-lg font-semibold text-stone-900">Seu pedido</h2>
              <button
                ref={botaoFecharRef}
                onClick={fechar}
                className="rounded-full p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                aria-label="Fechar carrinho"
              >
                <X size={20} />
              </button>
            </div>

            <ConteudoCarrinho onVoltarAoCardapio={fechar} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
