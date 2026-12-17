import { useId, type ComponentProps } from 'react'

// ComponentProps<'input'> = tudo que um <input> normal aceita (type, placeholder,
// onChange, ref...). Somamos o rótulo, a mensagem de erro e uma dica opcional.
type CampoProps = ComponentProps<'input'> & {
  rotulo: string
  erro?: string
  dica?: string
}

/**
 * Campo de formulário: rótulo + input + mensagem de erro.
 * Funciona direto com o React Hook Form: <Campo rotulo="Nome" {...register('nome')} />
 */
export function Campo({ rotulo, erro, dica, className = '', id, ...resto }: CampoProps) {
  // useId gera um id único, para ligar o <label> ao <input> (clicar no rótulo foca o campo)
  const idGerado = useId()
  const idCampo = id ?? idGerado

  return (
    <div className={className}>
      <label htmlFor={idCampo} className="mb-1.5 block text-sm font-medium text-stone-700">
        {rotulo}
      </label>
      <input
        id={idCampo}
        // aria-invalid avisa leitores de tela que o campo tem erro
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${idCampo}-erro` : undefined}
        className={`w-full rounded-lg bg-white px-3 py-2.5 text-stone-900 ring-1 transition duration-200 outline-none placeholder:text-stone-400 focus:ring-2 disabled:bg-stone-100 disabled:text-stone-500 ${
          erro ? 'ring-red-400 focus:ring-red-500' : 'ring-stone-300 focus:ring-marca'
        }`}
        {...resto}
      />
      {erro ? (
        <p id={`${idCampo}-erro`} className="mt-1 text-xs text-red-600">
          {erro}
        </p>
      ) : (
        dica && <p className="mt-1 text-xs text-stone-500">{dica}</p>
      )}
    </div>
  )
}
