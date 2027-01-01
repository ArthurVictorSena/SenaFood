// Funções de horário usadas no quadro de pedidos.

const formatadorHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** "2026-12-21T19:42:00.000Z" → "19:42" (no fuso horário do computador) */
export function formatarHora(dataIso: string): string {
  return formatadorHora.format(new Date(dataIso))
}

/** Minutos inteiros que se passaram entre a data e "agora" */
export function minutosDesde(dataIso: string, agora: Date): number {
  return Math.max(0, Math.floor((agora.getTime() - new Date(dataIso).getTime()) / 60_000))
}

/** 0 → "agora" · 12 → "há 12 min" · 85 → "há 1 h 25 min" */
export function tempoDecorrido(dataIso: string, agora: Date): string {
  const minutos = minutosDesde(dataIso, agora)
  if (minutos < 1) return 'agora'
  if (minutos < 60) return `há ${minutos} min`

  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  return resto ? `há ${horas} h ${resto} min` : `há ${horas} h`
}
