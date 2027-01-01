// =============================================================
// HORÁRIO DE FUNCIONAMENTO
//
// "Aberto" ou "Fechado" é CALCULADO a partir daqui, e não escrito à mão.
// Fica no pacote compartilhado porque é regra de negócio: o site usa
// para mostrar o selo, e a API pode usar para recusar pedidos fora do horário.
// =============================================================

/** O fuso horário do restaurante: a conta é sempre na hora de São Paulo */
export const FUSO_RESTAURANTE = 'America/Sao_Paulo'

// Dias da semana no padrão do JavaScript: 0 = domingo, 1 = segunda ... 6 = sábado
export const HORARIO_FUNCIONAMENTO = {
  dias: [2, 3, 4, 5, 6, 0], // terça a domingo (segunda fecha)
  abreMinutos: 18 * 60, // 18:00, em minutos desde a meia-noite
  fechaMinutos: 23 * 60, // 23:00
}

/** Texto do horário para a tela. Ao mudar HORARIO_FUNCIONAMENTO, mude aqui também. */
export const DESCRICAO_HORARIO = 'Ter a Dom, 18h às 23h'

const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

// Intl.DateTimeFormat com timeZone "traduz" um instante para a hora de São Paulo,
// não importa em que país esteja o computador de quem abriu o site.
// (Usamos 'en-US' só porque os nomes dos dias saem num formato fixo: Sun, Mon...)
const relogioDoRestaurante = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO_RESTAURANTE,
  weekday: 'short',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23', // 0 a 23 (sem "AM/PM")
})
const INDICE_DIA: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

/** Que dia é e que horas são EM SÃO PAULO neste instante */
function horaNoRestaurante(agora: Date): { diaSemana: number; minutos: number } {
  // formatToParts separa o texto em pedaços: [{type:'weekday', value:'Tue'}, {type:'hour', value:'19'}...]
  const partes = relogioDoRestaurante.formatToParts(agora)
  const pegar = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value ?? ''
  return {
    diaSemana: INDICE_DIA[pegar('weekday')],
    minutos: Number(pegar('hour')) * 60 + Number(pegar('minute')),
  }
}

/** 1080 → "18h" · 1110 → "18h30" */
function formatarHorario(minutos: number): string {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  return resto ? `${horas}h${String(resto).padStart(2, '0')}` : `${horas}h`
}

export type Funcionamento = {
  aberto: boolean
  /** Fechado: quando abre ("Abre hoje às 18h"). Aberto: até quando ("Até 23h"). */
  aviso: string
}

/** Está aberto agora? E, se não, quando abre? */
export function situacaoFuncionamento(agora: Date = new Date()): Funcionamento {
  const { dias, abreMinutos, fechaMinutos } = HORARIO_FUNCIONAMENTO
  const { diaSemana, minutos } = horaNoRestaurante(agora)

  if (dias.includes(diaSemana) && minutos >= abreMinutos && minutos < fechaMinutos) {
    return { aberto: true, aviso: `Até ${formatarHorario(fechaMinutos)}` }
  }

  // Fechado: procura o próximo dia de funcionamento, começando por hoje
  for (let diasAFrente = 0; diasAFrente <= 7; diasAFrente++) {
    const dia = (diaSemana + diasAFrente) % 7
    if (!dias.includes(dia)) continue
    if (diasAFrente === 0 && minutos >= abreMinutos) continue // hoje já passou da hora de abrir

    const quando = diasAFrente === 0 ? 'hoje' : diasAFrente === 1 ? 'amanhã' : NOMES_DIAS[dia]
    return { aberto: false, aviso: `Abre ${quando} às ${formatarHorario(abreMinutos)}` }
  }
  return { aberto: false, aviso: 'Fechado' } // só acontece se a lista de dias estiver vazia
}
