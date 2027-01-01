import type { Produto } from '@senafood/shared'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// =============================================================
// ESTADO GLOBAL DO CARRINHO (Zustand)
//
// "Estado" é um dado que, quando muda, faz a tela se atualizar.
// O carrinho precisa ser GLOBAL porque várias partes da tela usam:
// o botão "Adicionar" do card, o contador do cabeçalho e o carrinho
// lateral. Todos leem e alteram o mesmo lugar.
// =============================================================

export type ItemCarrinho = {
  produto: Produto
  quantidade: number
}

type EstadoCarrinho = {
  itens: ItemCarrinho[]
  aberto: boolean

  adicionar: (produto: Produto) => void
  aumentar: (produtoId: number) => void
  diminuir: (produtoId: number) => void
  remover: (produtoId: number) => void
  limpar: () => void
  abrir: () => void
  fechar: () => void

  // O carrinho guarda uma CÓPIA de cada produto (com o preço). Quando o
  // painel muda o preço ou esgota um produto, estas funções trocam a cópia
  // velha pela atual, para o cliente nunca ver um valor e pagar outro.
  sincronizarComCardapio: (produtos: Produto[]) => void
  atualizarProduto: (produto: Produto) => void
}

// Função auxiliar: devolve uma lista nova com a quantidade de UM item alterada.
// Itens que chegam a 0 saem da lista. Usada por "aumentar" e "diminuir".
function mudarQuantidade(itens: ItemCarrinho[], produtoId: number, diferenca: number): ItemCarrinho[] {
  return itens
    .map((item) =>
      item.produto.id === produtoId ? { ...item, quantidade: item.quantidade + diferenca } : item,
    )
    .filter((item) => item.quantidade > 0)
}

// persist(...) salva o carrinho no navegador (localStorage): se a pessoa
// fechar a aba e voltar depois, os itens continuam lá.
export const useCarrinho = create<EstadoCarrinho>()(
  persist(
    (set) => ({
      itens: [],
      aberto: false,

      adicionar: (produto) =>
        set((estado) => {
          const jaExiste = estado.itens.some((item) => item.produto.id === produto.id)
          if (jaExiste) {
            return { itens: mudarQuantidade(estado.itens, produto.id, +1) }
          }
          // Criamos uma lista NOVA ([...antigos, novo]) em vez de usar .push():
          // é assim que o React percebe que algo mudou e redesenha a tela.
          return { itens: [...estado.itens, { produto, quantidade: 1 }] }
        }),

      aumentar: (produtoId) => set((estado) => ({ itens: mudarQuantidade(estado.itens, produtoId, +1) })),
      diminuir: (produtoId) => set((estado) => ({ itens: mudarQuantidade(estado.itens, produtoId, -1) })),
      remover: (produtoId) =>
        set((estado) => ({ itens: estado.itens.filter((item) => item.produto.id !== produtoId) })),
      limpar: () => set({ itens: [] }),

      abrir: () => set({ aberto: true }),
      fechar: () => set({ aberto: false }),

      // Com o cardápio inteiro (ao abrir o site, ou ao reconectar com a API).
      // Também corrige um carrinho antigo salvo no navegador há dias.
      // flatMap: cada item vira [item atualizado] ou [] (se o produto
      // saiu do cardápio, o item some do carrinho).
      sincronizarComCardapio: (produtos) =>
        set((estado) => ({
          itens: estado.itens.flatMap((item) => {
            const atual = produtos.find((produto) => produto.id === item.produto.id)
            return atual ? [{ ...item, produto: atual }] : []
          }),
        })),

      // Com UM produto que acabou de ser editado no painel
      atualizarProduto: (produto) =>
        set((estado) => ({
          itens: estado.itens.map((item) => (item.produto.id === produto.id ? { ...item, produto } : item)),
        })),
    }),
    {
      name: 'senafood-carrinho', // nome da "gaveta" no localStorage
      // Salva SÓ os itens. Se salvasse o "aberto", o carrinho
      // já apareceria aberto quando a pessoa voltasse ao site.
      partialize: (estado) => ({ itens: estado.itens }),
    },
  ),
)

// Soma as quantidades (2 burgers + 1 batata = 3 itens)
export function contarItens(itens: ItemCarrinho[]): number {
  return itens.reduce((soma, item) => soma + item.quantidade, 0)
}

// Soma preço × quantidade de cada item, em centavos
export function calcularSubtotal(itens: ItemCarrinho[]): number {
  return itens.reduce((soma, item) => soma + item.produto.precoCentavos * item.quantidade, 0)
}

// Itens que esgotaram DEPOIS de entrar no carrinho (a API recusaria o pedido)
export function itensEsgotados(itens: ItemCarrinho[]): ItemCarrinho[] {
  return itens.filter((item) => !item.produto.disponivel)
}
