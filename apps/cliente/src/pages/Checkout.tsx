import { zodResolver } from '@hookform/resolvers/zod'
import {
  dadosEntregaSchema,
  formatarCep,
  formatarPreco,
  formatarTelefone,
  somenteDigitos,
  type DadosEntrega,
  type FormaPagamento,
} from '@senafood/shared'
import { Botao, Campo } from '@senafood/ui'
import { ArrowLeft, Banknote, CreditCard, LoaderCircle, MapPin, QrCode, Receipt, User } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { useFuncionamento } from '../hooks/useFuncionamento'
import { useRolarParaTopo } from '../hooks/useRolarParaTopo'
import { buscarEnderecoPorCep } from '../services/cep'
import { estimarTaxaEntrega } from '../services/entrega'
import { criarPedido } from '../services/pedidos'
import { restaurante } from '../services/restaurante'
import { AvisoEsgotados } from '../components/AvisoEsgotados'
import { calcularSubtotal, itensEsgotados, useCarrinho } from '../store/carrinho'

const OPCOES_PAGAMENTO: { valor: FormaPagamento; rotulo: string; descricao: string; icone: ReactNode }[] = [
  { valor: 'PIX', rotulo: 'Pix', descricao: 'Pague na entrega pelo QR Code', icone: <QrCode size={20} /> },
  { valor: 'CARTAO', rotulo: 'Cartão', descricao: 'Crédito ou débito na maquininha', icone: <CreditCard size={20} /> },
  { valor: 'DINHEIRO', rotulo: 'Dinheiro', descricao: 'Informe se precisa de troco', icone: <Banknote size={20} /> },
]

export function Checkout() {
  useRolarParaTopo()
  const navigate = useNavigate()
  const itens = useCarrinho((estado) => estado.itens)
  const limpar = useCarrinho((estado) => estado.limpar)
  const abrirCarrinho = useCarrinho((estado) => estado.abrir)
  const funcionamento = useFuncionamento()

  const [buscandoCep, setBuscandoCep] = useState(false)
  const [avisoCep, setAvisoCep] = useState<string | null>(null)
  // A mensagem de erro do envio (null = sem erro). Vem pronta da API,
  // como "O pedido mínimo é de R$ 20,00" ou "Batata Frita está esgotado".
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)

  // ---------- O formulário (React Hook Form) ----------
  // register: liga um <input> ao formulário
  // handleSubmit: valida tudo com o Zod antes de chamar a nossa função de envio
  // formState.errors: as mensagens de erro de cada campo
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DadosEntrega>({
    resolver: zodResolver(dadosEntregaSchema), // as regras vêm do pacote compartilhado
    mode: 'onTouched', // mostra o erro quando a pessoa SAI do campo, não a cada tecla
    defaultValues: {
      nome: '',
      telefone: '',
      cep: '',
      rua: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: '',
      trocoPara: '',
      observacao: '',
    },
  })

  // useWatch "observa" campos: quando eles mudam, a tela se atualiza
  const cep = useWatch({ control, name: 'cep' })
  const bairro = useWatch({ control, name: 'bairro' })
  const cidade = useWatch({ control, name: 'cidade' })
  const pagamento = useWatch({ control, name: 'pagamento' })

  // ---------- Busca automática do endereço pelo CEP ----------
  const ultimoCepBuscado = useRef('')

  useEffect(() => {
    const digitos = somenteDigitos(cep)
    // Só busca com 8 dígitos e se for um CEP diferente do último buscado
    if (digitos.length !== 8 || digitos === ultimoCepBuscado.current) return
    ultimoCepBuscado.current = digitos

    let cancelado = false
    setBuscandoCep(true)
    setAvisoCep(null)

    buscarEnderecoPorCep(digitos)
      .then((endereco) => {
        if (cancelado) return
        if (!endereco) {
          setAvisoCep('CEP não encontrado. Confira os números ou preencha o endereço manualmente.')
          return
        }
        // shouldValidate: tira a mensagem de erro dos campos que acabaram de ser preenchidos
        const opcoes = { shouldValidate: true, shouldDirty: true }
        setValue('rua', endereco.rua, opcoes)
        setValue('bairro', endereco.bairro, opcoes)
        setValue('cidade', `${endereco.cidade} - ${endereco.uf}`, opcoes)
        // Leva o cursor para o próximo campo que a pessoa precisa preencher
        setFocus(endereco.rua ? 'numero' : 'rua')
      })
      .catch(() => {
        if (!cancelado) setAvisoCep('Não foi possível buscar o CEP agora. Preencha o endereço manualmente.')
      })
      .finally(() => {
        if (!cancelado) setBuscandoCep(false)
      })

    return () => {
      cancelado = true
    }
  }, [cep, setValue, setFocus])

  // ---------- Valores do resumo ----------
  const subtotal = calcularSubtotal(itens)
  // Estimativa: o valor final é calculado pela API ao receber o pedido
  const entrega = bairro.trim().length >= 2 ? estimarTaxaEntrega(bairro, cidade) : null
  const total = subtotal + (entrega?.taxaCentavos ?? 0)
  const faltaParaMinimo = restaurante.pedidoMinimoCentavos - subtotal
  // Itens que o painel esgotou enquanto a pessoa preenchia o formulário
  const esgotados = itensEsgotados(itens)

  // ---------- Envio ----------
  // Só é chamada se o Zod aprovar TODOS os campos
  async function enviarPedido(dados: DadosEntrega) {
    if (faltaParaMinimo > 0 || esgotados.length > 0 || !entrega) return
    setErroEnvio(null)

    try {
      const pedido = await criarPedido({
        // troco só faz sentido para pagamento em dinheiro
        cliente: { ...dados, trocoPara: dados.pagamento === 'DINHEIRO' ? dados.trocoPara : undefined },
        // Só o ID e a quantidade de cada produto: o preço a API pega do cardápio dela
        itens: itens.map((item) => ({ produtoId: item.produto.id, quantidade: item.quantidade })),
      })
      // replace: true → o "voltar" do navegador não retorna para um checkout já enviado
      navigate(`/pedido/${pedido.id}`, { replace: true })
      limpar()
    } catch (erro) {
      // A API explica o motivo da recusa; se nem chegou nela, vem a mensagem de conexão
      setErroEnvio(erro instanceof Error ? erro.message : 'Não foi possível enviar o pedido. Tente novamente.')
    }
  }

  // Carrinho vazio: não tem o que finalizar
  if (itens.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
        <Receipt size={40} className="text-stone-300" />
        <h1 className="text-xl font-semibold text-stone-900">Seu carrinho está vazio</h1>
        <p className="text-stone-500">Adicione alguns itens do cardápio antes de finalizar o pedido.</p>
        <Link to="/" className="mt-2 font-medium text-marca hover:text-marca-escura">
          Ver cardápio
        </Link>
      </div>
    )
  }

  // Máscaras: formata o texto ANTES de entregar para o React Hook Form
  const registroTelefone = register('telefone')
  const registroCep = register('cep')

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 pb-16">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 transition hover:text-stone-900"
      >
        <ArrowLeft size={16} /> Voltar ao cardápio
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">Finalizar pedido</h1>

      {/* O <form> envolve as DUAS colunas: assim o botão "Confirmar", que fica
          no resumo, também envia o formulário. noValidate desliga a validação
          padrão do navegador, porque quem valida é o Zod. */}
      <form
        onSubmit={handleSubmit(enviarPedido)}
        noValidate
        className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8"
      >
        <div className="space-y-6">
          {/* ---------- 1. Dados pessoais ---------- */}
          <Secao numero={1} titulo="Seus dados" icone={<User size={18} />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                rotulo="Nome completo"
                autoComplete="name"
                erro={errors.nome?.message}
                {...register('nome')}
              />
              <Campo
                rotulo="Telefone (WhatsApp)"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="(11) 90000-0000"
                erro={errors.telefone?.message}
                {...registroTelefone}
                onChange={(evento) => {
                  evento.target.value = formatarTelefone(evento.target.value)
                  registroTelefone.onChange(evento)
                }}
              />
            </div>
          </Secao>

          {/* ---------- 2. Endereço ---------- */}
          <Secao numero={2} titulo="Endereço de entrega" icone={<MapPin size={18} />}>
            <div className="grid gap-4 sm:grid-cols-6">
              <div className="sm:col-span-2">
                <Campo
                  rotulo="CEP"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="00000-000"
                  erro={errors.cep?.message ?? avisoCep ?? undefined}
                  dica={buscandoCep ? 'Buscando endereço...' : 'Preenchemos o resto para você'}
                  {...registroCep}
                  onChange={(evento) => {
                    evento.target.value = formatarCep(evento.target.value)
                    registroCep.onChange(evento)
                  }}
                />
                <a
                  href="https://buscacepinter.correios.com.br/app/endereco/index.php"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-xs text-marca hover:underline"
                >
                  Não sei meu CEP
                </a>
              </div>
              <Campo
                rotulo="Rua"
                className="sm:col-span-4"
                autoComplete="address-line1"
                erro={errors.rua?.message}
                {...register('rua')}
                disabled={buscandoCep}
              />
              <Campo
                rotulo="Número"
                className="sm:col-span-2"
                inputMode="numeric"
                erro={errors.numero?.message}
                {...register('numero')}
              />
              <Campo
                rotulo="Complemento (opcional)"
                className="sm:col-span-4"
                placeholder="Apto, bloco, referência..."
                erro={errors.complemento?.message}
                {...register('complemento')}
              />
              <Campo
                rotulo="Bairro"
                className="sm:col-span-3"
                erro={errors.bairro?.message}
                {...register('bairro')}
                disabled={buscandoCep}
              />
              <Campo
                rotulo="Cidade"
                className="sm:col-span-3"
                erro={errors.cidade?.message}
                {...register('cidade')}
                disabled={buscandoCep}
              />
            </div>
          </Secao>

          {/* ---------- 3. Pagamento ---------- */}
          <Secao numero={3} titulo="Pagamento na entrega" icone={<Banknote size={18} />}>
            <fieldset>
              <legend className="sr-only">Forma de pagamento</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {OPCOES_PAGAMENTO.map((opcao) => (
                  // has-checked: estiliza o "card" quando o rádio dentro dele está marcado
                  <label
                    key={opcao.valor}
                    className="flex cursor-pointer gap-3 rounded-xl bg-white p-4 ring-1 ring-stone-200 transition duration-200 hover:ring-stone-300 has-checked:bg-marca-clara has-checked:ring-2 has-checked:ring-marca has-focus-visible:ring-2 has-focus-visible:ring-marca"
                  >
                    <input type="radio" value={opcao.valor} className="sr-only" {...register('pagamento')} />
                    <span className="text-marca">{opcao.icone}</span>
                    <span>
                      <span className="block font-medium text-stone-900">{opcao.rotulo}</span>
                      <span className="block text-xs text-stone-500">{opcao.descricao}</span>
                    </span>
                  </label>
                ))}
              </div>
              {errors.pagamento && <p className="mt-2 text-xs text-red-600">{errors.pagamento.message}</p>}
            </fieldset>

            {pagamento === 'DINHEIRO' && (
              <Campo
                rotulo="Troco para quanto? (opcional)"
                className="mt-4 sm:max-w-xs"
                inputMode="numeric"
                placeholder="Ex.: 100"
                dica="Deixe em branco se não precisar de troco"
                {...register('trocoPara')}
              />
            )}

            <div className="mt-4">
              <label htmlFor="observacao" className="mb-1.5 block text-sm font-medium text-stone-700">
                Observações (opcional)
              </label>
              <textarea
                id="observacao"
                rows={3}
                placeholder="Ex.: sem cebola, interfone quebrado..."
                className="w-full resize-none rounded-lg bg-white px-3 py-2.5 text-stone-900 ring-1 ring-stone-300 transition duration-200 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-marca"
                {...register('observacao')}
              />
              {errors.observacao && <p className="mt-1 text-xs text-red-600">{errors.observacao.message}</p>}
            </div>
          </Secao>
        </div>

        {/* ---------- Resumo (coluna da direita) ---------- */}
        <aside>
          <div className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-stone-200 lg:sticky lg:top-20">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-stone-900">Resumo do pedido</h2>
              <button
                type="button" // sem isso, um botão dentro de <form> ENVIA o formulário
                onClick={abrirCarrinho}
                className="text-sm font-medium text-marca hover:text-marca-escura"
              >
                Editar itens
              </button>
            </div>

            <ul className="space-y-2 border-b border-stone-100 pb-4 text-sm">
              {itens.map((item) => (
                <li key={item.produto.id} className="flex justify-between gap-3">
                  <span className="text-stone-600">
                    <span className="font-medium text-stone-900">{item.quantidade}×</span> {item.produto.nome}
                    {!item.produto.disponivel && <span className="ml-1.5 text-xs font-medium text-red-600">(esgotado)</span>}
                  </span>
                  <span className="shrink-0 text-stone-900">
                    {formatarPreco(item.produto.precoCentavos * item.quantidade)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone-600">Subtotal</dt>
                <dd className="text-stone-900">{formatarPreco(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-600">Taxa de entrega</dt>
                <dd className="text-stone-900">
                  {entrega ? formatarPreco(entrega.taxaCentavos) : <span className="text-stone-400">Informe o CEP</span>}
                </dd>
              </div>
              {entrega && !entrega.bairroAtendido && (
                <p className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-500">
                  Bairro fora da área de demonstração: aplicamos a taxa padrão.
                </p>
              )}
              <div className="flex justify-between border-t border-stone-100 pt-3 text-base">
                <dt className="font-semibold text-stone-900">Total</dt>
                <dd className="font-semibold text-stone-900">{formatarPreco(total)}</dd>
              </div>
            </dl>

            {/* Fora do horário: num restaurante real o pedido seria recusado. Como é uma
                demonstração (o recrutador pode abrir o site às 10h da manhã), só avisamos,
                o mesmo critério da taxa padrão para bairros fora da área. */}
            {!funcionamento.aberto && (
              <p className="rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600">
                <strong className="font-medium text-stone-800">Estamos fechados agora</strong> ({funcionamento.aviso.toLowerCase()}).
                Como este site é uma demonstração, você pode fazer o pedido mesmo assim.
              </p>
            )}

            {faltaParaMinimo > 0 && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Faltam <strong>{formatarPreco(faltaParaMinimo)}</strong> para o pedido mínimo de{' '}
                {formatarPreco(restaurante.pedidoMinimoCentavos)}.
              </p>
            )}

            {/* "Editar itens" (acima) abre o carrinho, onde dá para remover */}
            {esgotados.length > 0 && <AvisoEsgotados esgotados={esgotados} />}

            {erroEnvio && (
              // role="alert": leitores de tela anunciam a mensagem assim que ela aparece
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {erroEnvio}
              </p>
            )}

            <Botao type="submit" className="w-full" disabled={isSubmitting || faltaParaMinimo > 0 || esgotados.length > 0}>
              {isSubmitting ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" /> Enviando pedido...
                </>
              ) : (
                `Confirmar pedido · ${formatarPreco(total)}`
              )}
            </Botao>
          </div>
        </aside>
      </form>
    </div>
  )
}

// Um "bloco" numerado do formulário
function Secao({ numero, titulo, icone, children }: { numero: number; titulo: string; icone: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-white p-5 ring-1 ring-stone-200 sm:p-6">
      <h2 className="mb-5 flex items-center gap-3 font-semibold text-stone-900">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-marca-clara text-sm text-marca">
          {numero}
        </span>
        {titulo}
        <span className="ml-auto text-stone-300">{icone}</span>
      </h2>
      {children}
    </section>
  )
}
