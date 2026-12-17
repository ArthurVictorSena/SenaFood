import { useEffect } from 'react'

/**
 * Ao abrir uma página nova, volta a rolagem para o topo.
 * Sem isso, quem clicou em "Finalizar pedido" lá embaixo do cardápio
 * chegaria no checkout já rolado para o meio da página.
 *
 * Hooks são funções que começam com "use" e reaproveitam lógica de React.
 */
export function useRolarParaTopo() {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
}
