import { Navigate, Route, Routes } from 'react-router'
import { MenuLateral } from './components/MenuLateral'
import { GerenciarCardapio } from './pages/GerenciarCardapio'
import { QuadroPedidos } from './pages/QuadroPedidos'

// Esqueleto do painel: o menu existe em todas as páginas, e o <Routes>
// escolhe qual página mostrar de acordo com o endereço.
// (Sem login por enquanto: o painel abre direto nos pedidos.)
function App() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-800">
      <MenuLateral />
      {/* lg:pl-60 abre espaço para o menu, que no computador fica fixo à esquerda */}
      <main className="lg:pl-60">
        <Routes>
          {/* Quem abrir o endereço "/" é mandado para /pedidos.
              replace: troca o endereço no histórico, então o "voltar" do navegador
              não fica preso indo e voltando entre "/" e "/pedidos". */}
          <Route path="/" element={<Navigate to="/pedidos" replace />} />
          <Route path="/pedidos" element={<QuadroPedidos />} />
          <Route path="/cardapio" element={<GerenciarCardapio />} />
          {/* Qualquer outro endereço também cai nos pedidos */}
          <Route path="*" element={<Navigate to="/pedidos" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
