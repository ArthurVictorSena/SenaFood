import type { ButtonHTMLAttributes } from 'react'

// "variante" decide a aparência. Usar um tipo com opções fixas faz o
// editor sugerir os valores e acusar erro se alguém digitar "primario" errado.
type Variante = 'primario' | 'secundario' | 'perigo'
type Tamanho = 'md' | 'sm'

// O Botao aceita tudo que um <button> normal aceita (onClick, disabled, type...)
// mais a nossa "variante" e o "tamanho". O "&" junta os dois tipos.
type BotaoProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante
  tamanho?: Tamanho
}

const estilosPorVariante: Record<Variante, string> = {
  primario: 'bg-marca text-white hover:bg-marca-escura',
  secundario: 'bg-white text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50',
  perigo: 'bg-red-600 text-white hover:bg-red-700',
}

const estilosPorTamanho: Record<Tamanho, string> = {
  md: 'px-5 py-2.5 text-base',
  sm: 'px-3 py-1.5 text-sm',
}

export function Botao({ variante = 'primario', tamanho = 'md', className = '', ...resto }: BotaoProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50 ${estilosPorVariante[variante]} ${estilosPorTamanho[tamanho]} ${className}`}
      {...resto}
    />
  )
}
