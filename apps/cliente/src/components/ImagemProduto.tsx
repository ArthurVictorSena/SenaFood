import { UtensilsCrossed } from 'lucide-react'

type Props = {
  url: string | null
  alt: string
}

// Mostra a foto do produto. Se o produto ainda não tem foto (url = null),
// mostra um quadro com ícone no lugar, para o layout não "quebrar".
export function ImagemProduto({ url, alt }: Props) {
  if (!url) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-marca-clara text-marca/50">
        <UtensilsCrossed size={32} />
      </div>
    )
  }

  // loading="lazy": o navegador só baixa a imagem quando ela está perto de
  // aparecer na tela. Deixa a página bem mais rápida com muitos produtos.
  return <img src={url} alt={alt} loading="lazy" className="h-full w-full object-cover" />
}
