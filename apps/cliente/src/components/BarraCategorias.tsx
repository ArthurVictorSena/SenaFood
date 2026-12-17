import type { Categoria } from '@senafood/shared'

// "Props" são os dados que o componente recebe de quem o usa,
// como os parâmetros de uma função.
type Props = {
  categorias: Categoria[]
  ativaId: number | null
  onSelecionar: (id: number) => void
}

export function BarraCategorias({ categorias, ativaId, onSelecionar }: Props) {
  return (
    // Gruda logo abaixo do cabeçalho (que tem 64px = top-16)
    <nav className="sticky top-16 z-10 -mx-4 border-b border-stone-200 bg-stone-50/95 backdrop-blur sm:mx-0">
      {/* overflow-x-auto: no celular, a lista rola para o lado se não couber */}
      <ul className="flex gap-2 overflow-x-auto px-4 py-3 sm:px-0">
        {categorias.map((categoria) => {
          const ativa = categoria.id === ativaId
          return (
            <li key={categoria.id} className="shrink-0">
              <button
                onClick={() => onSelecionar(categoria.id)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition duration-200 ${
                  ativa
                    ? 'bg-marca text-white'
                    : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:text-stone-900 hover:ring-stone-300'
                }`}
              >
                {categoria.nome}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
