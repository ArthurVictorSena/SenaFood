import {
  alteracaoProdutoSchema,
  lerPreco,
  precoParaCampo,
  type AlteracaoProduto,
  type Produto,
} from '@senafood/shared'
import { Botao, Campo } from '@senafood/ui'
import { LoaderCircle, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { MiniaturaProduto } from './MiniaturaProduto'

type EditarProdutoProps = {
  produto: Produto | null // null = gaveta fechada
  onFechar: () => void
  // Salva as mudanças. Se a API recusar, a Promise "falha" (lança o erro)
  // e a gaveta mostra a mensagem, sem fechar.
  onSalvar: (produto: Produto, mudancas: AlteracaoProduto) => Promise<void>
}

// Gaveta com o formulário de edição de um produto. Mesma "moldura" da
// gaveta de detalhes do pedido: fundo escuro, Esc fecha, página não rola.
export function EditarProduto({ produto, onFechar, onSalvar }: EditarProdutoProps) {
  const aberto = produto !== null

  useEffect(() => {
    if (!aberto) return

    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') onFechar()
    }

    document.addEventListener('keydown', aoApertarTecla)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', aoApertarTecla)
      document.body.style.overflow = ''
    }
  }, [aberto, onFechar])

  return (
    <AnimatePresence>
      {produto && (
        <>
          <motion.div
            key="fundo"
            className="fixed inset-0 z-40 bg-stone-900/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onFechar}
          />

          <motion.aside
            key="gaveta"
            role="dialog"
            aria-modal="true"
            aria-label={`Editar ${produto.nome}`}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-stone-200 px-5">
              <h2 className="text-lg font-semibold text-stone-900">Editar produto</h2>
              <button
                onClick={onFechar}
                className="rounded-full p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                aria-label="Fechar edição"
              >
                <X size={20} />
              </button>
            </div>

            {/* key={produto.id}: abrir OUTRO produto recria o formulário do zero,
                com os valores dele (e sem erros "herdados" do anterior). */}
            <Formulario key={produto.id} produto={produto} onFechar={onFechar} onSalvar={onSalvar} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

type Erros = Partial<Record<'nome' | 'descricao' | 'preco', string>>

// O formulário em si. Formulário pequeno: usa useState simples em vez do
// React Hook Form (o site do cliente usa, porque o checkout tem muitos campos).
function Formulario({ produto, onFechar, onSalvar }: Omit<EditarProdutoProps, 'produto'> & { produto: Produto }) {
  // Os campos começam com os valores atuais do produto
  const [nome, setNome] = useState(produto.nome)
  const [descricao, setDescricao] = useState(produto.descricao)
  const [preco, setPreco] = useState(precoParaCampo(produto.precoCentavos))
  const [erros, setErros] = useState<Erros>({})
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const idDescricao = useId()
  const nomeRef = useRef<HTMLInputElement>(null)

  // Ao abrir, o cursor já vai para o primeiro campo
  useEffect(() => {
    nomeRef.current?.focus()
  }, [])

  async function salvar(evento: FormEvent) {
    evento.preventDefault() // sem isso, o navegador recarregaria a página ao enviar

    // 1. Converte o preço digitado ("29,90") em centavos (2990)
    const precoCentavos = lerPreco(preco)

    // 2. Confere os campos com o MESMO schema que a API usa
    const resultado = alteracaoProdutoSchema.safeParse({
      nome,
      descricao,
      precoCentavos: precoCentavos ?? undefined,
    })

    const novosErros: Erros = {}
    if (precoCentavos === null) novosErros.preco = 'Digite um preço como 29,90'
    if (!resultado.success) {
      for (const problema of resultado.error.issues) {
        // O schema chama o campo de "precoCentavos"; o formulário, de "preco"
        const campo = problema.path[0] === 'precoCentavos' ? 'preco' : problema.path[0]
        if (campo === 'nome' || campo === 'descricao' || campo === 'preco') novosErros[campo] ??= problema.message
      }
    }
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0 || !resultado.success) return

    // 3. Manda só o que MUDOU (o que ficou igual nem viaja até a API)
    const dados = resultado.data // já sem espaços sobrando nas pontas (.trim() do schema)
    const mudancas: AlteracaoProduto = {}
    if (dados.nome !== produto.nome) mudancas.nome = dados.nome
    if (dados.descricao !== produto.descricao) mudancas.descricao = dados.descricao
    if (dados.precoCentavos !== produto.precoCentavos) mudancas.precoCentavos = dados.precoCentavos

    if (Object.keys(mudancas).length === 0) return onFechar() // nada mudou

    setSalvando(true)
    setErroEnvio(null)
    try {
      await onSalvar(produto, mudancas)
      onFechar()
    } catch (erro) {
      setErroEnvio(erro instanceof Error ? erro.message : 'Não foi possível salvar. Tente novamente.')
      setSalvando(false)
    }
  }

  return (
    // noValidate: quem valida é o Zod, não as mensagens padrão do navegador
    <form onSubmit={salvar} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <div className="flex items-center gap-3">
          <MiniaturaProduto url={produto.imagemUrl} alt={produto.nome} />
          <p className="text-sm text-stone-500">
            As mudanças aparecem <strong className="font-medium text-stone-700">na hora</strong> no site do cliente.
          </p>
        </div>

        <Campo
          ref={nomeRef}
          rotulo="Nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          erro={erros.nome}
          maxLength={60}
        />

        {/* O Campo do pacote ui é só para <input>; a descrição precisa de várias
            linhas, então usa um <textarea> com o mesmo visual */}
        <div>
          <label htmlFor={idDescricao} className="mb-1.5 block text-sm font-medium text-stone-700">
            Descrição
          </label>
          <textarea
            id={idDescricao}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            rows={4}
            maxLength={200}
            aria-invalid={erros.descricao ? true : undefined}
            className={`w-full resize-none rounded-lg bg-white px-3 py-2.5 text-stone-900 ring-1 transition duration-200 outline-none focus:ring-2 ${
              erros.descricao ? 'ring-red-400 focus:ring-red-500' : 'ring-stone-300 focus:ring-marca'
            }`}
          />
          <p className={`mt-1 text-xs ${erros.descricao ? 'text-red-600' : 'text-stone-500'}`}>
            {erros.descricao ?? `${descricao.length}/200 caracteres`}
          </p>
        </div>

        <Campo
          rotulo="Preço (R$)"
          value={preco}
          onChange={(e) => setPreco(e.target.value)}
          erro={erros.preco}
          dica="Ex.: 29,90. Pedidos já feitos mantêm o preço antigo."
          // inputMode="decimal": no celular, abre o teclado numérico com vírgula
          inputMode="decimal"
        />

        {erroEnvio && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {erroEnvio}
          </p>
        )}
      </div>

      <div className="flex shrink-0 gap-3 border-t border-stone-200 px-5 py-4">
        <Botao type="button" variante="secundario" className="flex-1" onClick={onFechar}>
          Cancelar
        </Botao>
        <Botao type="submit" className="flex-1" disabled={salvando}>
          {salvando ? (
            <>
              <LoaderCircle size={18} className="animate-spin" /> Salvando...
            </>
          ) : (
            'Salvar'
          )}
        </Botao>
      </div>
    </form>
  )
}
