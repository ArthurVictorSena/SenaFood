import { serve } from '@hono/node-server'
import { app } from './app.ts'

// =============================================================
// LIGA A API no seu computador.
//
// É aqui que o Node entra em cena: ele fica "escutando" a porta 3000,
// e cada requisição que chega é entregue ao app (app.fetch) para ser
// respondida. Lembra do restaurante? O Node é o garçom que nunca fica
// parado esperando a cozinha: enquanto um pedido consulta o ViaCEP,
// ele já está atendendo o próximo.
// =============================================================

// process.env lê variáveis de ambiente; sem PORT definida, usa 3000
const PORTA = Number(process.env.PORT ?? 3000)

serve({ fetch: app.fetch, port: PORTA }, (info) => {
  console.log(`🍔 API SenaFood no ar em http://localhost:${info.port}`)
})
