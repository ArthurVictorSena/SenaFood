import type { StatusPedido } from '@senafood/shared'

// =============================================================
// Como cada status APARECE no painel: cor da etiqueta e texto do
// botão de avançar. É só visual, por isso fica no app admin
// (a regra de "para onde pode ir" está no pacote compartilhado).
// =============================================================

/** Cores da etiqueta de cada status */
export const COR_STATUS: Record<StatusPedido, string> = {
  RECEBIDO: 'bg-marca-clara text-marca-escura',
  EM_PREPARO: 'bg-amber-100 text-amber-800',
  SAIU_PARA_ENTREGA: 'bg-sky-100 text-sky-800',
  ENTREGUE: 'bg-green-100 text-green-800',
  CANCELADO: 'bg-red-100 text-red-700',
}

/**
 * Texto do botão que leva o pedido para a PRÓXIMA etapa.
 * O botão fala a ação ("Iniciar preparo"), não o status de destino:
 * quem está na cozinha com pressa entende mais rápido.
 * Partial<...> = nem todo status tem botão (ENTREGUE e CANCELADO são finais).
 */
export const ACAO_AVANCAR: Partial<Record<StatusPedido, string>> = {
  RECEBIDO: 'Iniciar preparo',
  EM_PREPARO: 'Saiu para entrega',
  SAIU_PARA_ENTREGA: 'Confirmar entrega',
}
