/**
 * Monta o link de uma foto do Pexels (uso gratuito) já no tamanho certo.
 * Os parâmetros pedem ao Pexels uma versão comprimida e redimensionada:
 * um card pequeno não precisa baixar a foto original de vários MB.
 *
 * fotoPexels(123)             → 400px de largura (cards)
 * fotoPexels(123, 1200, 450)  → recortada em 1200×450 (capa em formato de faixa)
 */
export function fotoPexels(id: number, largura = 400, altura?: number): string {
  let url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${largura}`

  // Com altura, o Pexels já entrega a foto recortada (fit=crop).
  // Sem isso, baixaríamos a foto inteira só para o navegador cortar e jogar fora a maior parte.
  if (altura) {
    url += `&h=${altura}&fit=crop`
  }

  return url
}
