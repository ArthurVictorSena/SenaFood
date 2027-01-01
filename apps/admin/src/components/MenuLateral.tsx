import { ClipboardList, UtensilsCrossed } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'

const LINKS: { para: string; rotulo: string; icone: ReactNode }[] = [
  { para: '/pedidos', rotulo: 'Pedidos', icone: <ClipboardList size={18} /> },
  { para: '/cardapio', rotulo: 'Cardápio', icone: <UtensilsCrossed size={18} /> },
]

// Um componente só para os dois tamanhos de tela:
// - celular: barra no topo, com os links lado a lado
// - computador (lg): coluna fixa à esquerda, com os links um embaixo do outro
export function MenuLateral() {
  return (
    <aside className="sticky top-0 z-20 border-b border-stone-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:border-r lg:border-b-0">
      <div className="flex h-16 items-center gap-4 px-4 lg:h-auto lg:flex-col lg:items-stretch lg:gap-6 lg:px-4 lg:py-5">
        <div className="flex shrink-0 items-center gap-2 lg:px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-marca text-xs font-bold text-white">
            SF
          </span>
          <span className="text-lg font-bold tracking-tight text-stone-900">
            Sena<span className="text-marca">Food</span>
            <span className="ml-1.5 text-sm font-medium text-stone-400">Painel</span>
          </span>
        </div>

        <nav aria-label="Menu do painel" className="ml-auto lg:ml-0">
          <ul className="flex gap-1 lg:flex-col">
            {LINKS.map((link) => (
              <li key={link.para}>
                {/* NavLink é um Link que sabe se a página dele está aberta (isActive),
                    para destacarmos o item atual do menu */}
                <NavLink
                  to={link.para}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition duration-200 ${
                      isActive ? 'bg-marca-clara text-marca-escura' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`
                  }
                >
                  {link.icone}
                  {/* No celular estreito, só o ícone; o texto aparece a partir de sm */}
                  <span className="sr-only sm:not-sr-only">{link.rotulo}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  )
}
