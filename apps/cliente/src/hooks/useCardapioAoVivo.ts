import { useEffect, useState } from 'react'
import { buscarCardapio, ouvirCardapio } from '../services/cardapio'
import { marcarErroCardapio, receberCardapio, receberProduto } from '../store/cardapio'

/**
 * Mantém o cardápio sempre igual ao da API, sem recarregar a página.
 * Chamado UMA vez, no App: assim existe um só canal aberto por visitante,
 * qualquer que seja a página em que ele esteja.
 *
 * - Ao conectar (e ao reconectar depois de uma queda), busca o cardápio inteiro.
 * - Depois, cada produto editado no painel chega pelo canal e é trocado na hora.
 * - Se a API estiver desligada, o EventSource continua tentando sozinho:
 *   quando ela voltar, o cardápio aparece sem a pessoa fazer nada.
 */
export function useCardapioAoVivo(): void {
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let cancelado = false
    let religar: ReturnType<typeof setTimeout> | undefined
    // Conta os produtos que chegaram pelo canal. Se chegar algum DURANTE a
    // busca do cardápio inteiro, a resposta pode estar velha: busca de novo.
    let mudancas = 0

    function recarregar() {
      const mudancasAntes = mudancas
      buscarCardapio()
        .then((cardapio) => {
          if (cancelado) return
          if (mudancas !== mudancasAntes) return recarregar()
          receberCardapio(cardapio)
        })
        .catch(() => {
          if (!cancelado) marcarErroCardapio()
        })
    }

    const fecharCanal = ouvirCardapio(
      (produto) => {
        mudancas += 1
        receberProduto(produto)
      },
      (situacao) => {
        if (situacao === 'conectado') recarregar()
        else marcarErroCardapio() // só aparece se o cardápio ainda não tinha chegado
        // O navegador desistiu de reconectar sozinho: religamos o canal em 5 s
        if (situacao === 'encerrado') religar = setTimeout(() => setTentativa((t) => t + 1), 5000)
      },
    )

    return () => {
      cancelado = true
      fecharCanal()
      clearTimeout(religar)
    }
  }, [tentativa])
}
