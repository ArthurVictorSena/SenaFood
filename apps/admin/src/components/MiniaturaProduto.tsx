import { UtensilsCrossed } from 'lucide-react'

// Foto pequena do produto. Sem foto (url = null), mostra um ícone no lugar.
// (O site do cliente tem o ImagemProduto, maior; aqui basta um quadradinho.)
// "tamanho" deixa a mesma peça servir à gaveta (pequena) e à lista (grande).
const TAMANHOS = {
  pequena: 'h-14 w-14 rounded-lg',
  grande: 'h-16 w-16 rounded-xl sm:h-20 sm:w-20',
}

type MiniaturaProdutoProps = {
  url: string | null
  alt: string
  tamanho?: keyof typeof TAMANHOS // keyof = só aceita 'pequena' ou 'grande'
}

export function MiniaturaProduto({ url, alt, tamanho = 'pequena' }: MiniaturaProdutoProps) {
  return (
    <div className={`${TAMANHOS[tamanho]} shrink-0 overflow-hidden bg-marca-clara`}>
      {url ? (
        <img src={url} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-marca/50">
          <UtensilsCrossed size={20} />
        </div>
      )}
    </div>
  )
}
