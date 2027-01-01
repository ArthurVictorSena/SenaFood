import { criarClienteApi } from '@senafood/shared'

// Endereço da API. Em desenvolvimento é o localhost:3000; ao publicar,
// a variável VITE_API_URL (arquivo .env) aponta para o endereço online.
// O Vite só entrega ao navegador as variáveis que começam com "VITE_".
export const URL_API: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

// A função que todos os services usam para falar com a API
export const chamarApi = criarClienteApi(URL_API)
