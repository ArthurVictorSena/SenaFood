import type { DadosEntrega, ItemPedido, Pedido, StatusPedido } from '@senafood/shared'
import { buscarProduto } from './cardapio.ts'

// =============================================================
// PEDIDOS DE EXEMPLO — carregados toda vez que a API liga, para o
// painel não abrir vazio na demonstração.
// =============================================================

type Exemplo = {
  id: number
  minutosAtras: number // horários relativos ao momento em que a API ligou
  status: StatusPedido
  cliente: DadosEntrega
  itens: [produtoId: number, quantidade: number][]
  taxaEntregaCentavos: number
}

// Monta um Pedido completo a partir de um exemplo resumido,
// pegando nome e preço do cardápio de verdade.
function montarExemplo({ id, minutosAtras, status, cliente, itens, taxaEntregaCentavos }: Exemplo): Pedido {
  const itensPedido: ItemPedido[] = itens.map(([produtoId, quantidade]) => {
    const produto = buscarProduto(produtoId)
    // Se alguém apagar um produto do cardápio e esquecer dos exemplos,
    // a API avisa na hora de ligar, em vez de mostrar um pedido quebrado.
    if (!produto) throw new Error(`Pedido de exemplo #${id} usa o produto ${produtoId}, que não existe no cardápio.`)
    return { produtoId, nome: produto.nome, precoUnitarioCentavos: produto.precoCentavos, quantidade }
  })
  const subtotalCentavos = itensPedido.reduce((soma, i) => soma + i.precoUnitarioCentavos * i.quantidade, 0)

  return {
    id,
    status,
    cliente,
    itens: itensPedido,
    subtotalCentavos,
    taxaEntregaCentavos,
    totalCentavos: subtotalCentavos + taxaEntregaCentavos,
    criadoEm: new Date(Date.now() - minutosAtras * 60_000).toISOString(),
  }
}

// Telefones propositalmente falsos (90000-000X): o painel tem botões de
// ligar e de WhatsApp, e um número "realista" poderia ser de alguém de verdade.
const EXEMPLOS: Exemplo[] = [
  {
    id: 1001,
    minutosAtras: 85,
    status: 'ENTREGUE',
    cliente: {
      nome: 'Gustavo Lima',
      telefone: '(11) 90000-0001',
      cep: '04029-200',
      rua: 'Avenida Ibirapuera',
      numero: '2300',
      bairro: 'Moema',
      cidade: 'São Paulo - SP',
      pagamento: 'CARTAO',
    },
    itens: [
      [2, 1],
      [3, 1],
      [5, 2],
      [7, 2],
    ],
    taxaEntregaCentavos: 1000,
  },
  {
    id: 1002,
    minutosAtras: 63,
    status: 'CANCELADO',
    cliente: {
      nome: 'Camila Rocha',
      telefone: '(11) 90000-0002',
      cep: '05013-001',
      rua: 'Rua Cardoso de Almeida',
      numero: '900',
      bairro: 'Perdizes',
      cidade: 'São Paulo - SP',
      pagamento: 'DINHEIRO',
    },
    itens: [[10, 1]],
    taxaEntregaCentavos: 1000,
  },
  {
    id: 1003,
    minutosAtras: 48,
    status: 'ENTREGUE',
    cliente: {
      nome: 'Pedro Oliveira',
      telefone: '(11) 90000-0003',
      cep: '01208-000',
      rua: 'Rua das Palmeiras',
      numero: '220',
      bairro: 'Santa Cecília',
      cidade: 'São Paulo - SP',
      pagamento: 'PIX',
    },
    itens: [
      [1, 2],
      [6, 1],
    ],
    taxaEntregaCentavos: 700,
  },
  {
    id: 1004,
    minutosAtras: 27,
    status: 'SAIU_PARA_ENTREGA',
    cliente: {
      nome: 'Beatriz Santos',
      telefone: '(11) 90000-0004',
      cep: '04010-100',
      rua: 'Rua Domingos de Morais',
      numero: '1500',
      complemento: 'Casa 2',
      bairro: 'Vila Mariana',
      cidade: 'São Paulo - SP',
      pagamento: 'CARTAO',
      observacao: 'Interfone quebrado, ligar ao chegar.',
    },
    itens: [
      [11, 2],
      [7, 2],
      [13, 1],
    ],
    taxaEntregaCentavos: 900,
  },
  {
    id: 1005,
    minutosAtras: 19,
    status: 'EM_PREPARO',
    cliente: {
      nome: 'Lucas Ferreira',
      telefone: '(11) 90000-0005',
      cep: '05422-001',
      rua: 'Rua dos Pinheiros',
      numero: '870',
      bairro: 'Pinheiros',
      cidade: 'São Paulo - SP',
      pagamento: 'PIX',
    },
    itens: [
      [14, 1],
      [8, 1],
    ],
    taxaEntregaCentavos: 900,
  },
  {
    id: 1006,
    minutosAtras: 14,
    status: 'EM_PREPARO',
    cliente: {
      nome: 'Juliana Pereira',
      telefone: '(11) 90000-0006',
      cep: '01513-000',
      rua: 'Rua Galvão Bueno',
      numero: '300',
      bairro: 'Liberdade',
      cidade: 'São Paulo - SP',
      pagamento: 'CARTAO',
    },
    itens: [
      [2, 2],
      [5, 1],
      [12, 2],
    ],
    taxaEntregaCentavos: 600,
  },
  {
    id: 1007,
    minutosAtras: 6,
    status: 'RECEBIDO',
    cliente: {
      nome: 'Rafael Almeida',
      telefone: '(11) 90000-0007',
      cep: '01305-100',
      rua: 'Rua Augusta',
      numero: '1200',
      bairro: 'Consolação',
      cidade: 'São Paulo - SP',
      pagamento: 'DINHEIRO',
      trocoPara: '100',
      observacao: 'Sem cebola no lanche, por favor.',
    },
    itens: [
      [3, 1],
      [5, 1],
      [7, 1],
    ],
    taxaEntregaCentavos: 500,
  },
  {
    id: 1008,
    minutosAtras: 2,
    status: 'RECEBIDO',
    cliente: {
      nome: 'Mariana Costa',
      telefone: '(11) 90000-0008',
      cep: '01323-000',
      rua: 'Rua Treze de Maio',
      numero: '512',
      complemento: 'Apto 31',
      bairro: 'Bela Vista',
      cidade: 'São Paulo - SP',
      pagamento: 'PIX',
    },
    itens: [
      [10, 2],
      [6, 1],
    ],
    taxaEntregaCentavos: 500,
  },
]

export function criarPedidosExemplo(): Pedido[] {
  return EXEMPLOS.map(montarExemplo)
}
