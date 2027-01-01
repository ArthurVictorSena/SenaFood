import type { ItemCarrinho } from '../store/carrinho'

// Aviso de que um item do carrinho acabou enquanto a pessoa navegava.
// Usado no carrinho e no checkout. role="alert": o leitor de tela anuncia na hora.
export function AvisoEsgotados({ esgotados }: { esgotados: ItemCarrinho[] }) {
  // Intl.ListFormat junta os nomes do jeito brasileiro: "Batata, Coca e Limonada"
  const nomes = new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(
    esgotados.map((item) => item.produto.nome),
  )
  const plural = esgotados.length > 1

  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
      <strong className="font-medium">{nomes}</strong> {plural ? 'esgotaram' : 'esgotou'} agora há pouco. Remova{' '}
      {plural ? 'esses itens' : 'o item'} para continuar.
    </p>
  )
}
