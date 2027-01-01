import { somenteDigitos } from '@senafood/shared'

type EnderecoOficial = { bairro: string; cidade: string }

type RespostaViaCep = {
  bairro?: string
  localidade?: string
  erro?: boolean | string
}

/**
 * A API consulta o ViaCEP POR CONTA PRÓPRIA, em vez de confiar no bairro
 * que veio do formulário. Motivo: o campo bairro é editável, e alguém de
 * Moema (R$ 10,00) poderia digitar "Sé" para pagar R$ 5,00.
 *
 * Devolve:
 *   - o endereço oficial do CEP
 *   - null se o CEP não existe
 *   - lança erro se o ViaCEP estiver fora do ar ou demorar demais
 */
export async function consultarCep(cep: string): Promise<EnderecoOficial | null> {
  const resposta = await fetch(`https://viacep.com.br/ws/${somenteDigitos(cep)}/json/`, {
    // Se o ViaCEP não responder em 4 s, desiste (o cliente não fica esperando para sempre)
    signal: AbortSignal.timeout(4000),
  })
  if (!resposta.ok) throw new Error(`ViaCEP respondeu ${resposta.status}`)

  const dados = (await resposta.json()) as RespostaViaCep
  if (dados.erro) return null

  return { bairro: dados.bairro ?? '', cidade: dados.localidade ?? '' }
}
