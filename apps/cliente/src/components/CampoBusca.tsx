import { Search, X } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

/**
 * Campo de busca do cardápio.
 *
 * O texto buscado fica no ENDEREÇO da página (/?busca=bacon), e não numa
 * variável escondida. Vantagens:
 *  - o link pode ser compartilhado e abre já com a busca feita
 *  - recarregar a página não perde a busca
 *  - qualquer componente lê a busca pelo endereço, sem precisar de estado global
 */
export function CampoBusca({ className = '' }: { className?: string }) {
  const [parametros, setParametros] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const busca = parametros.get('busca') ?? ''

  function aoDigitar(texto: string) {
    // Se a pessoa buscar estando em outra página (ex.: checkout), leva ela ao cardápio
    if (pathname !== '/') {
      navigate(texto ? `/?busca=${encodeURIComponent(texto)}` : '/')
      return
    }
    // replace: true → cada letra digitada NÃO vira uma entrada no histórico do "voltar"
    setParametros(texto ? { busca: texto } : {}, { replace: true })
  }

  return (
    <div className={`relative ${className}`}>
      <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-stone-400" />
      <input
        type="search"
        value={busca}
        onChange={(evento) => aoDigitar(evento.target.value)}
        placeholder="Buscar no cardápio..."
        aria-label="Buscar no cardápio"
        className="w-full rounded-full bg-stone-100 py-2.5 pr-10 pl-10 text-sm text-stone-900 ring-1 ring-transparent transition duration-200 outline-none placeholder:text-stone-400 focus:bg-white focus:ring-marca [&::-webkit-search-cancel-button]:hidden"
      />
      {busca && (
        <button
          onClick={() => aoDigitar('')}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-stone-400 transition hover:bg-stone-200 hover:text-stone-700"
          aria-label="Limpar busca"
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}
