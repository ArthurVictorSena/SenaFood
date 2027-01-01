import { fotoPexels, type Cardapio, type Categoria, type Produto } from '@senafood/shared'
import { sinoProdutos } from './avisos.ts'

// =============================================================
// CARDÁPIO — agora mora na API.
//
// É a API que precisa saber os preços: quando um pedido chega, ela
// procura cada produto AQUI e usa o preço daqui, ignorando qualquer
// valor que venha do navegador. Sem banco de dados, os dados ficam
// escritos no código (e na memória enquanto a API está ligada).
// =============================================================

// O "id" identifica a categoria e nunca muda; a "ordem" decide a posição
// na tela. Por isso as categorias novas (5 e 6) podem aparecer no meio.
const categorias: Categoria[] = [
  { id: 1, nome: 'Burgers', ordem: 1 },
  { id: 5, nome: 'Combos', ordem: 2 },
  { id: 6, nome: 'Hot Dogs', ordem: 3 },
  { id: 2, nome: 'Acompanhamentos', ordem: 4 },
  { id: 3, nome: 'Bebidas', ordem: 5 },
  { id: 4, nome: 'Sobremesas', ordem: 6 },
]

// "let" (e não "const") porque o painel pode editar os produtos: a lista é
// TROCADA por uma nova a cada edição. Como tudo fica na memória, reiniciar a
// API devolve o cardápio a este estado original (bom para a demonstração).
let produtos: Produto[] = [
  {
    id: 1,
    categoriaId: 1,
    nome: 'Sena Clássico',
    descricao: 'Pão brioche, blend de 160g, queijo derretido, cogumelos salteados e cebola caramelizada.',
    precoCentavos: 2990,
    imagemUrl: fotoPexels(31992843),
    disponivel: true,
  },
  {
    id: 2,
    categoriaId: 1,
    nome: 'Duplo Bacon',
    descricao: 'Dois blends de 120g, cheddar duplo, bacon crocante e cebola caramelizada.',
    precoCentavos: 3790,
    imagemUrl: fotoPexels(11264609),
    disponivel: true,
  },
  {
    id: 3,
    categoriaId: 1,
    nome: 'Smash Bacon',
    descricao: 'Blend de 120g prensado na chapa, queijo prato derretido e fatias de bacon crocante.',
    precoCentavos: 2690,
    imagemUrl: fotoPexels(15010289),
    disponivel: true,
  },
  {
    id: 14,
    categoriaId: 1,
    nome: 'Sena Completo',
    descricao: 'Blend de 160g, ovo, bacon, queijo, alface, pimentão amarelo e cebola roxa.',
    precoCentavos: 3490,
    imagemUrl: fotoPexels(24387057),
    disponivel: true,
  },
  {
    id: 10,
    categoriaId: 5,
    nome: 'Combo Sena',
    descricao: 'Burger com cheddar, bacon e maionese da casa + batata frita + refrigerante lata.',
    precoCentavos: 4490,
    imagemUrl: fotoPexels(11462923),
    disponivel: true,
  },
  {
    id: 11,
    categoriaId: 6,
    nome: 'Hot Dog Chili',
    descricao: 'Pão macio, salsicha, chili de carne, cheddar cremoso e bacon. Acompanha ketchup.',
    precoCentavos: 2490,
    imagemUrl: fotoPexels(36501078),
    disponivel: true,
  },
  {
    id: 5,
    categoriaId: 2,
    nome: 'Batata Frita',
    descricao: 'Porção de 300g, sequinha e crocante. Acompanha molho da casa.',
    precoCentavos: 1690,
    imagemUrl: fotoPexels(17354196),
    disponivel: true,
  },
  {
    id: 6,
    categoriaId: 2,
    nome: 'Onion Rings',
    descricao: 'Anéis de cebola empanados, acompanha molho barbecue.',
    precoCentavos: 1890,
    imagemUrl: fotoPexels(37358770),
    disponivel: true,
  },
  {
    id: 7,
    categoriaId: 3,
    nome: 'Coca-Cola Lata',
    descricao: 'Lata de 350ml, bem gelada.',
    precoCentavos: 650,
    imagemUrl: fotoPexels(4134246),
    disponivel: true,
  },
  {
    id: 12,
    categoriaId: 3,
    nome: 'Fanta Laranja Lata',
    descricao: 'Lata de 350ml, bem gelada.',
    precoCentavos: 650,
    imagemUrl: fotoPexels(13950097),
    disponivel: true,
  },
  {
    id: 8,
    categoriaId: 3,
    nome: 'Limonada da Casa',
    descricao: '500ml, limão espremido na hora, com gelo e rodelas de limão.',
    precoCentavos: 990,
    imagemUrl: fotoPexels(16976656),
    disponivel: true,
  },
  {
    id: 13,
    categoriaId: 4,
    nome: 'Copo de Sorvete',
    descricao: 'Duas bolas à sua escolha: creme e chocolate com pedaços de brownie.',
    precoCentavos: 1290,
    imagemUrl: fotoPexels(33530221),
    disponivel: true,
  },
]

/** O cardápio completo, para a rota GET /cardapio */
export function lerCardapio(): Cardapio {
  return { categorias, produtos }
}

/** Procura um produto pelo id (usado ao montar um pedido). undefined = não existe. */
export function buscarProduto(id: number): Produto | undefined {
  return produtos.find((produto) => produto.id === id)
}

/** Substitui um produto que já existe pela versão editada e avisa quem está ouvindo. */
export function atualizarProduto(atualizado: Produto): void {
  produtos = produtos.map((produto) => (produto.id === atualizado.id ? atualizado : produto))
  // Toca o sino: o site do cliente mostra o preço novo (ou "Esgotado") na hora
  sinoProdutos.tocar(atualizado)
}
