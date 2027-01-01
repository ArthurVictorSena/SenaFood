import type { Pedido } from '@senafood/shared'
import { sinoPedidos } from './avisos.ts'
import { criarPedidosExemplo } from './pedidosExemplo.ts'

// =============================================================
// ONDE OS PEDIDOS FICAM GUARDADOS — o "quadro branco" da API.
//
// Sem banco de dados: os pedidos vivem numa lista na MEMÓRIA do
// programa. Enquanto a API está ligada, o site escreve aqui e o
// painel lê daqui. Desligou ou reiniciou, a lista volta aos exemplos.
//
// Todo o resto da API só mexe nos pedidos por estas funções. Se um
// dia entrar um banco de dados, só ESTE arquivo muda (cada função
// passa a fazer uma consulta ao banco), e as rotas continuam iguais.
// Esse padrão tem nome: "repositório".
// =============================================================

// Limite para a memória não crescer sem fim (alguém poderia criar
// milhares de pedidos de propósito). Passou disso, os mais antigos saem.
const LIMITE_PEDIDOS = 200

let pedidos: Pedido[] = criarPedidosExemplo()

/** Todos os pedidos, do mais novo para o mais antigo */
export function listarPedidos(): Pedido[] {
  return [...pedidos].reverse()
}

/** Um pedido pelo número. undefined = não existe. */
export function buscarPedido(id: number): Pedido | undefined {
  return pedidos.find((pedido) => pedido.id === id)
}

/**
 * Guarda um pedido novo e devolve ele com o NÚMERO definido.
 *
 * Quem dá o número é quem salva, no mesmo instante (como o "auto incremento"
 * de um banco de dados). Se o número fosse escolhido antes, durante a espera
 * pelo ViaCEP, dois pedidos simultâneos poderiam pegar o mesmo número.
 */
export function salvarPedido(dados: Omit<Pedido, 'id'>): Pedido {
  const id = Math.max(1000, ...pedidos.map((pedido) => pedido.id)) + 1
  const pedido: Pedido = { id, ...dados }
  // slice(-LIMITE) mantém só os últimos LIMITE pedidos da lista
  pedidos = [...pedidos, pedido].slice(-LIMITE_PEDIDOS)
  sinoPedidos.tocar(pedido) // toca o sino: o painel recebe o pedido novo na hora
  return pedido
}

/** Substitui um pedido que já existe pela versão atualizada */
export function atualizarPedido(atualizado: Pedido): void {
  pedidos = pedidos.map((pedido) => (pedido.id === atualizado.id ? atualizado : pedido))
  sinoPedidos.tocar(atualizado) // toca o sino: a página do cliente vê o status novo na hora
}
