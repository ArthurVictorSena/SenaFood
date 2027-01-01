import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { ErroDeNegocio } from './regras/erros.ts'
import { rotasCardapio } from './rotas/cardapio.ts'
import { rotasPedidos } from './rotas/pedidos.ts'

// =============================================================
// O APP: junta as rotas e as configurações da API.
//
// Fica separado do servidor.ts de propósito: este arquivo só DESCREVE
// a API; quem a "liga" numa porta é o servidor.ts. Assim, no futuro,
// dá para publicar este mesmo app em outro lugar (como a Vercel)
// sem mudar nada aqui.
// =============================================================

// Quais sites podem conversar com a API pelo navegador.
// Em produção, a variável ORIGENS_PERMITIDAS traz os endereços publicados,
// separados por vírgula. Sem ela, valem os endereços locais de desenvolvimento.
const origensPermitidas = process.env.ORIGENS_PERMITIDAS?.split(',') ?? [
  'http://localhost:5173', // site do cliente
  'http://localhost:5174', // painel admin
]

export const app = new Hono()

// CORS: por segurança, o navegador BLOQUEIA um site de ler respostas de
// outro endereço (localhost:5173 → localhost:3000 conta como "outro").
// Este middleware responde ao navegador: "esses sites aqui podem".
// (Middleware = código que roda antes de todas as rotas, como a recepção
// de um prédio que confere todo mundo antes de liberar a entrada.)
app.use('*', cors({ origin: origensPermitidas }))

// GET / → só para conferir se a API está no ar
app.get('/', (c) => c.json({ nome: 'API SenaFood', status: 'no ar' }))

app.route('/cardapio', rotasCardapio)
app.route('/pedidos', rotasPedidos)

// Endereço que não existe → 404 em JSON (o padrão seria um texto solto)
app.notFound((c) => c.json({ erro: 'Rota não encontrada.' }, 404))

// Todo erro lançado (throw) em qualquer rota cai aqui
app.onError((erro, c) => {
  // Erro esperado: responde com o status e a mensagem da regra
  if (erro instanceof ErroDeNegocio) {
    return c.json({ erro: erro.message }, erro.status)
  }
  // Erro inesperado (bug): registra no terminal, mas NÃO mostra detalhes do
  // código para quem chamou (isso poderia ajudar alguém a atacar a API)
  console.error('[erro inesperado]', erro)
  return c.json({ erro: 'Erro interno no servidor. Tente novamente.' }, 500)
})
