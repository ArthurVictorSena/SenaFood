import { normalizarTexto, type Produto } from '@senafood/shared'
import { SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { BarraCategorias } from '../components/BarraCategorias'
import { CampoBusca } from '../components/CampoBusca'
import { CapaRestaurante } from '../components/CapaRestaurante'
import { CardProduto } from '../components/CardProduto'
import { Destaques } from '../components/Destaques'
import { ResumoCarrinho } from '../components/ResumoCarrinho'
import { buscarCardapio, type Cardapio as DadosCardapio } from '../services/cardapio'
import { restaurante } from '../services/restaurante'

export function Cardapio() {
  // useState cria um "estado" local: [valorAtual, funçãoQueMudaOValor].
  // Começa como null porque, ao abrir a página, os dados ainda não chegaram.
  const [cardapio, setCardapio] = useState<DadosCardapio | null>(null)
  const [erro, setErro] = useState(false)
  const [categoriaAtiva, setCategoriaAtiva] = useState<number | null>(null)

  // A busca vem do endereço da página (/?busca=bacon), escrita pelo CampoBusca
  const [parametros] = useSearchParams()
  const busca = parametros.get('busca') ?? ''
  const termo = normalizarTexto(busca)

  // useEffect roda código DEPOIS que a tela aparece. O [] no final significa
  // "rode só uma vez, quando a página abrir". É o lugar certo para buscar dados.
  useEffect(() => {
    let cancelado = false // evita atualizar a tela se a pessoa já saiu da página

    buscarCardapio()
      .then((dados) => {
        if (cancelado) return
        setCardapio(dados)
        setCategoriaAtiva(dados.categorias[0]?.id ?? null)
      })
      .catch(() => {
        if (!cancelado) setErro(true)
      })

    return () => {
      cancelado = true
    }
  }, [])

  function selecionarCategoria(id: number) {
    setCategoriaAtiva(id)
    // Rola a página suavemente até a seção daquela categoria
    document.getElementById(`categoria-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      {/* ---------- Apresentação do restaurante ---------- */}
      <CapaRestaurante restaurante={restaurante} />

      {/* ---------- Duas colunas no computador ----------
          Esquerda: cardápio (ocupa o espaço que sobrar: 1fr)
          Direita: carrinho com largura fixa de 340px
          No celular (abaixo de "lg") vira uma coluna só e o carrinho some daqui
          (lá ele é a gaveta que abre pelo ícone da sacola). */}
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pt-8 pb-16 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {/* No celular a busca não cabe no cabeçalho, então aparece aqui */}
          <CampoBusca className="mb-6 sm:hidden" />

          {/* ---------- Conteúdo: erro, carregando, busca ou cardápio ---------- */}
          {erro && (
            <p className="py-10 text-center text-stone-500">
              Não foi possível carregar o cardápio. Tente novamente em instantes.
            </p>
          )}

          {!erro && !cardapio && <EsqueletoCardapio />}

          {/* Com texto na busca: mostra só os resultados */}
          {cardapio && termo && <ResultadosBusca busca={busca} produtos={filtrarProdutos(cardapio.produtos, termo)} />}

          {/* Sem busca: vitrine + cardápio completo por categoria */}
          {cardapio && !termo && (
            <>
              <Destaques produtos={buscarDestaques(cardapio.produtos, restaurante.destaquesIds)} />

              {/* Espaço entre a vitrine e o cardápio completo */}
              <div className="h-8" />

              <BarraCategorias
                categorias={cardapio.categorias}
                ativaId={categoriaAtiva}
                onSelecionar={selecionarCategoria}
              />

              <div className="space-y-10 pt-6">
                {[...cardapio.categorias]
                  .sort((a, b) => a.ordem - b.ordem)
                  .map((categoria) => {
                    const produtosDaCategoria = cardapio.produtos.filter((p) => p.categoriaId === categoria.id)
                    if (produtosDaCategoria.length === 0) return null

                    return (
                      // scroll-mt-32: ao rolar até aqui, deixa espaço para o cabeçalho
                      // e a barra de categorias, que ficam grudados no topo
                      <section key={categoria.id} id={`categoria-${categoria.id}`} className="scroll-mt-32">
                        <h2 className="mb-4 text-xl font-semibold text-stone-900">{categoria.nome}</h2>
                        <div className="grid gap-4 md:grid-cols-2">
                          {produtosDaCategoria.map((produto, indice) => (
                            <CardProduto key={produto.id} produto={produto} indice={indice} />
                          ))}
                        </div>
                      </section>
                    )
                  })}
              </div>
            </>
          )}
        </div>

        {/* hidden lg:block → escondido no celular, visível a partir de telas grandes */}
        <aside className="hidden lg:block">
          <ResumoCarrinho />
        </aside>
      </div>
    </>
  )
}

// Procura o termo no nome E na descrição: buscar "bacon" encontra
// o "Duplo Bacon" e também o "Sena Completo", que tem bacon na descrição.
function filtrarProdutos(produtos: Produto[], termo: string): Produto[] {
  return produtos.filter((produto) => normalizarTexto(`${produto.nome} ${produto.descricao}`).includes(termo))
}

function ResultadosBusca({ busca, produtos }: { busca: string; produtos: Produto[] }) {
  if (produtos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <SearchX size={36} className="text-stone-300" />
        <p className="font-medium text-stone-900">Nada encontrado para “{busca}”</p>
        <p className="text-sm text-stone-500">Tente buscar por outro nome ou ingrediente.</p>
      </div>
    )
  }

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold text-stone-900">
        {produtos.length} {produtos.length === 1 ? 'resultado' : 'resultados'} para “{busca}”
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {produtos.map((produto, indice) => (
          <CardProduto key={produto.id} produto={produto} indice={indice} />
        ))}
      </div>
    </section>
  )
}

// Pega os produtos da vitrine NA ORDEM dos ids escolhidos.
// Se algum id não existir mais (produto removido), ele é ignorado em vez de quebrar a tela.
function buscarDestaques(produtos: Produto[], ids: number[]): Produto[] {
  return ids
    .map((id) => produtos.find((produto) => produto.id === id))
    .filter((produto): produto is Produto => produto !== undefined)
}

// "Esqueleto": blocos cinza pulsando no formato do conteúdo, enquanto ele carrega.
// Passa a sensação de que a página é mais rápida do que um simples "Carregando...".
function EsqueletoCardapio() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-label="Carregando cardápio">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-36 animate-pulse rounded-xl bg-stone-200/70" />
      ))}
    </div>
  )
}
