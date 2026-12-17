import { somenteDigitos } from '@senafood/shared'

export type EnderecoCep = {
  rua: string
  bairro: string
  cidade: string
  uf: string
}

// Formato da resposta do ViaCEP (só os campos que usamos)
type RespostaViaCep = {
  logradouro?: string
  bairro?: string
  localidade?: string
  uf?: string
  erro?: boolean | string // o ViaCEP responde { "erro": true } quando o CEP não existe
}

/**
 * Busca o endereço de um CEP no ViaCEP (serviço gratuito, sem cadastro).
 * Devolve null se o CEP não existir.
 * Se a internet ou o serviço falharem, o fetch "lança" um erro, e quem chamou decide o que fazer.
 */
export async function buscarEnderecoPorCep(cep: string): Promise<EnderecoCep | null> {
  const digitos = somenteDigitos(cep)
  if (digitos.length !== 8) return null

  // fetch faz uma requisição HTTP, como o navegador faz ao abrir um site.
  // "await" espera a resposta chegar sem travar a tela.
  const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`)
  if (!resposta.ok) throw new Error(`ViaCEP respondeu ${resposta.status}`)

  const dados: RespostaViaCep = await resposta.json()
  if (dados.erro) return null

  return {
    rua: dados.logradouro ?? '',
    bairro: dados.bairro ?? '',
    cidade: dados.localidade ?? '',
    uf: dados.uf ?? '',
  }
}
