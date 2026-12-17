import { STATUS_PEDIDO } from '@senafood/shared'
import { Botao } from '@senafood/ui'
import { motion } from 'motion/react'

// Tela provisória do painel admin: usa o MESMO Botao e os MESMOS status
// do pacote compartilhado que o site do cliente usa.

function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-stone-100 text-stone-800">
      <motion.div
        className="flex flex-col items-center gap-6"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        <h1 className="text-3xl font-bold">
          SenaFood <span className="text-marca">Painel</span>
        </h1>

        <ul className="flex flex-wrap justify-center gap-2">
          {STATUS_PEDIDO.map((status) => (
            <li key={status} className="rounded-full bg-marca-clara px-3 py-1 text-sm text-marca-escura">
              {status}
            </li>
          ))}
        </ul>

        <div className="flex gap-3">
          <Botao>Entrar</Botao>
          <Botao variante="secundario">Esqueci a senha</Botao>
        </div>
      </motion.div>
    </main>
  )
}

export default App
