import { situacaoFuncionamento, type Funcionamento } from '@senafood/shared'
import { useEffect, useState } from 'react'

/**
 * Diz se o restaurante está aberto AGORA (pelo horário de São Paulo)
 * e se atualiza sozinho: às 18h00 o selo vira "Aberto" sem recarregar a página.
 *
 * Por que precisa do relógio? O React só redesenha a tela quando um estado
 * muda. A cada 30 s recalculamos a situação; se ela mudou, a tela acompanha.
 */
export function useFuncionamento(): Funcionamento {
  // useState(() => ...): a função roda só na primeira vez (cálculo inicial)
  const [situacao, setSituacao] = useState(() => situacaoFuncionamento())

  useEffect(() => {
    const relogio = setInterval(() => {
      const nova = situacaoFuncionamento()
      // Só troca o estado se algo mudou: evita redesenhar a tela à toa a cada 30 s
      setSituacao((atual) => (atual.aberto === nova.aberto && atual.aviso === nova.aviso ? atual : nova))
    }, 30_000)
    return () => clearInterval(relogio)
  }, [])

  return situacao
}
