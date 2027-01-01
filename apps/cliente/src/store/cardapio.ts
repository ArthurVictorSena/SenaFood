import type { Cardapio, Produto } from '@senafood/shared'
import { create } from 'zustand'
import { useCarrinho } from './carrinho'

// =============================================================
// ESTADO GLOBAL DO CARDÁPIO (Zustand)
//
// Antes, a página do cardápio buscava os dados sozinha. Agora o
// cardápio muda AO VIVO (o painel pode esgotar um produto ou mudar
// um preço), e isso interessa a mais de uma parte do site: a vitrine,
// o carrinho e o checkout. Por isso ele mora aqui, num lugar só, e
// é mantido atualizado pelo hook useCardapioAoVivo (chamado no App).
// =============================================================

type EstadoCardapio = {
  cardapio: Cardapio | null // null = ainda não chegou
  erro: boolean // true = não deu para carregar (API desligada)
}

export const useCardapio = create<EstadoCardapio>()(() => ({
  cardapio: null,
  erro: false,
}))

// As funções que MUDAM o estado ficam fora do create: só o hook
// useCardapioAoVivo as chama. setState troca só os campos informados.

/** Chegou o cardápio inteiro: guarda e atualiza o carrinho junto. */
export function receberCardapio(cardapio: Cardapio): void {
  useCardapio.setState({ cardapio, erro: false })
  // getState() lê/usa outro store fora de um componente
  useCarrinho.getState().sincronizarComCardapio(cardapio.produtos)
}

/** Um produto foi editado no painel: troca só ele, na vitrine e no carrinho. */
export function receberProduto(produto: Produto): void {
  useCardapio.setState((estado) => ({
    cardapio: estado.cardapio && {
      ...estado.cardapio,
      produtos: estado.cardapio.produtos.map((p) => (p.id === produto.id ? produto : p)),
    },
  }))
  useCarrinho.getState().atualizarProduto(produto)
}

/** Não deu para falar com a API. Se o cardápio já estava na tela, ele continua lá. */
export function marcarErroCardapio(): void {
  if (!useCardapio.getState().cardapio) useCardapio.setState({ erro: true })
}
