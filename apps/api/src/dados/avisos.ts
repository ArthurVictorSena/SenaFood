import type { Pedido, Produto } from '@senafood/shared'

// =============================================================
// AVISOS DE MUDANÇA — os "sinos" da cozinha.
//
// Toda vez que algo muda (um pedido é criado ou muda de status, um
// produto é pausado ou muda de preço), o repositório toca o sino
// daquele assunto. Quem quer saber das mudanças se inscreve (ouvir) e
// é chamado na hora. As rotas de "eventos" usam isso para avisar os
// navegadores que estão com a página aberta.
//
// Isso é o padrão "observador" (ou "publicar/assinar"): quem muda o
// dado não precisa saber QUEM está ouvindo, só toca o sino.
// =============================================================

export type Sino<T> = {
  /** Inscreve uma função para ser chamada a cada mudança. Devolve a função que cancela a inscrição. */
  ouvir: (ouvinte: (valor: T) => void) => () => void
  /** Avisa todos os inscritos que este valor foi criado ou mudou. */
  tocar: (valor: T) => void
}

// <T> = "genérico": o mesmo código serve para sinos de qualquer tipo.
// criarSino<Pedido>() só aceita e entrega pedidos; criarSino<Produto>(), produtos.
function criarSino<T>(): Sino<T> {
  // Set = lista sem repetidos, com add/delete rápidos
  const ouvintes = new Set<(valor: T) => void>()

  return {
    ouvir(ouvinte) {
      ouvintes.add(ouvinte)
      return () => {
        ouvintes.delete(ouvinte)
      }
    },
    tocar(valor) {
      for (const ouvinte of ouvintes) {
        ouvinte(valor)
      }
    },
  }
}

/** Pedido criado ou com status novo */
export const sinoPedidos = criarSino<Pedido>()

/** Produto editado no painel (pausado, preço novo...) */
export const sinoProdutos = criarSino<Produto>()
