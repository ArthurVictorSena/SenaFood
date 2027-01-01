// Quadrinho de número do topo das páginas ("Em andamento: 3", "Esgotados: 1").
// Fica dentro de um <dl> (lista de "termo + valor"): <dt> é o rótulo, <dd> o valor.
export function NumeroResumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    // min-w-28: quadrinhos com a mesma largura, mesmo com números de tamanhos diferentes
    <div className="min-w-28 rounded-2xl bg-white px-5 py-3 ring-1 ring-stone-200">
      <dt className="text-sm text-stone-500">{rotulo}</dt>
      <dd className="mt-0.5 text-xl font-bold sm:text-2xl text-stone-900 tabular-nums">{valor}</dd>
    </div>
  )
}
