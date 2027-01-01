import { useEffect, useState } from 'react'

/**
 * Devolve a data/hora atual e se atualiza sozinho a cada "intervaloMs".
 *
 * Por que precisa disso? O React só redesenha a tela quando um estado muda.
 * Sem este "relógio", o cartão escrito "há 2 min" ficaria parado em
 * "há 2 min" para sempre. Com ele, a cada 30 s o estado muda, a tela é
 * redesenhada e o texto passa para "há 3 min".
 */
export function useAgora(intervaloMs = 30_000): Date {
  const [agora, setAgora] = useState(() => new Date())

  useEffect(() => {
    // setInterval repete a função a cada intervaloMs...
    const relogio = setInterval(() => setAgora(new Date()), intervaloMs)
    // ...e clearInterval desliga o relógio quando a tela sai de uso
    return () => clearInterval(relogio)
  }, [intervaloMs])

  return agora
}
