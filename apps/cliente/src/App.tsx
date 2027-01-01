import { Route, Routes } from 'react-router'
import { Cabecalho } from './components/Cabecalho'
import { CarrinhoLateral } from './components/CarrinhoLateral'
import { useCardapioAoVivo } from './hooks/useCardapioAoVivo'
import { AcompanharPedido } from './pages/AcompanharPedido'
import { Cardapio } from './pages/Cardapio'
import { Checkout } from './pages/Checkout'

// O App define o "esqueleto" do site: o cabeçalho e o carrinho lateral
// existem em todas as páginas, e o <Routes> escolhe qual página mostrar
// de acordo com o endereço.
function App() {
  // Cardápio (e preços do carrinho) sempre iguais aos da API, em qualquer página
  useCardapioAoVivo()

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800">
      <Cabecalho />
      <main>
        <Routes>
          <Route path="/" element={<Cardapio />} />
          <Route path="/checkout" element={<Checkout />} />
          {/* ":id" é uma parte variável do endereço: /pedido/1001, /pedido/1002... */}
          <Route path="/pedido/:id" element={<AcompanharPedido />} />
        </Routes>
      </main>
      <CarrinhoLateral />
    </div>
  )
}

export default App
