import {
  formatarPreco,
  ROTULOS_PAGAMENTO,
  ROTULOS_STATUS,
  type Pedido,
  type StatusPedido,
} from "@senafood/shared";
import { Bike, ChefHat, CircleCheck, House, Receipt } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { useRolarParaTopo } from "../hooks/useRolarParaTopo";
import { buscarPedido } from "../services/pedidos";

// As etapas que aparecem na linha do tempo (CANCELADO fica de fora: é um desvio, não uma etapa)
const ETAPAS: { status: StatusPedido; icone: ReactNode }[] = [
  { status: "RECEBIDO", icone: <Receipt size={18} /> },
  { status: "EM_PREPARO", icone: <ChefHat size={18} /> },
  { status: "SAIU_PARA_ENTREGA", icone: <Bike size={18} /> },
  { status: "ENTREGUE", icone: <House size={18} /> },
];

export function AcompanharPedido() {
  useRolarParaTopo();

  // useParams lê os pedaços variáveis do endereço: em /pedido/1001, id = "1001"
  const { id } = useParams();

  // Três situações possíveis, cada uma com um valor:
  // undefined = ainda carregando · null = não encontrado · Pedido = encontrado
  const [pedido, setPedido] = useState<Pedido | null | undefined>(undefined);

  useEffect(() => {
    let cancelado = false;
    buscarPedido(Number(id)).then((encontrado) => {
      if (!cancelado) setPedido(encontrado);
    });
    return () => {
      cancelado = true;
    };
  }, [id]);

  if (pedido === undefined) {
    return (
      <div className="mx-auto mt-10 h-96 max-w-3xl animate-pulse rounded-xl bg-stone-200/70" />
    );
  }

  if (pedido === null) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold text-stone-900">
          Pedido não encontrado
        </h1>
        <p className="mt-2 text-stone-500">
          Confira o link ou faça um novo pedido.
        </p>
        <Link
          to="/"
          className="mt-4 inline-block font-medium text-marca hover:text-marca-escura"
        >
          Voltar ao cardápio
        </Link>
      </div>
    );
  }

  const etapaAtual = ETAPAS.findIndex(
    (etapa) => etapa.status === pedido.status,
  );
  const primeiroNome = pedido.cliente.nome.split(" ")[0];
  const { cliente } = pedido;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-16">
      {/* ---------- Confirmação ---------- */}
      <div className="flex flex-col items-center text-center">
        <motion.div
          // Pequeno "pop" no ícone de sucesso: a única animação mais marcante da página,
          // porque este é o momento de comemorar
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="rounded-full bg-green-100 p-3 text-green-600"
        >
          <CircleCheck size={40} />
        </motion.div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          Pedido #{pedido.id} recebido!
        </h1>
        <p className="mt-2 text-stone-500">
          Obrigado, {primeiroNome}! O restaurante já recebeu seu pedido.
        </p>
      </div>

      {/* ---------- Linha do tempo ---------- */}
      <section className="mt-8 rounded-xl bg-white p-5 ring-1 ring-stone-200 sm:p-6">
        <h2 className="sr-only">Andamento do pedido</h2>
        <ol className="grid grid-cols-4 gap-2">
          {ETAPAS.map((etapa, indice) => {
            const concluida = indice <= etapaAtual;
            const atual = indice === etapaAtual;
            return (
              <li
                key={etapa.status}
                className="relative flex flex-col items-center text-center"
              >
                {/* Linha que liga uma etapa à próxima */}
                {indice < ETAPAS.length - 1 && (
                  <span
                    className={`absolute top-5 left-1/2 h-0.5 w-full ${indice < etapaAtual ? "bg-marca" : "bg-stone-200"}`}
                  />
                )}
                <span
                  className={`relative flex h-10 w-10 items-center justify-center rounded-full ${
                    concluida
                      ? "bg-marca text-white"
                      : "bg-stone-100 text-stone-400"
                  } ${atual ? "ring-4 ring-marca/20" : ""}`}
                >
                  {etapa.icone}
                </span>
                <span
                  className={`mt-2 text-xs sm:text-sm ${concluida ? "font-medium text-stone-900" : "text-stone-400"}`}
                >
                  {ROTULOS_STATUS[etapa.status]}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* ---------- Detalhes ---------- */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="mb-3 font-semibold text-stone-900">Itens</h2>
          <ul className="space-y-2 text-sm">
            {pedido.itens.map((item) => (
              <li key={item.produtoId} className="flex justify-between gap-3">
                <span className="text-stone-600">
                  <span className="font-medium text-stone-900">
                    {item.quantidade}×
                  </span>{" "}
                  {item.nome}
                </span>
                <span className="shrink-0">
                  {formatarPreco(item.precoUnitarioCentavos * item.quantidade)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Subtotal</dt>
              <dd>{formatarPreco(pedido.subtotalCentavos)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Taxa de entrega</dt>
              <dd>{formatarPreco(pedido.taxaEntregaCentavos)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-base font-semibold text-stone-900">
              <dt>Total</dt>
              <dd>{formatarPreco(pedido.totalCentavos)}</dd>
            </div>
          </dl>
        </section>

        <section className="space-y-4 rounded-xl bg-white p-5 text-sm ring-1 ring-stone-200">
          <div>
            <h2 className="mb-1 font-semibold text-stone-900">Entrega em</h2>
            <p className="text-stone-600">
              {cliente.rua}, {cliente.numero}
              {cliente.complemento ? ` · ${cliente.complemento}` : ""}
              <br />
              {cliente.bairro} · {cliente.cidade}
            </p>
          </div>
          <div>
            <h2 className="mb-1 font-semibold text-stone-900">Pagamento</h2>
            <p className="text-stone-600">
              {ROTULOS_PAGAMENTO[cliente.pagamento]}
              {cliente.trocoPara ? ` · troco para R$ ${cliente.trocoPara}` : ""}
            </p>
          </div>
          {cliente.observacao && (
            <div>
              <h2 className="mb-1 font-semibold text-stone-900">Observações</h2>
              <p className="text-stone-600">{cliente.observacao}</p>
            </div>
          )}
        </section>
      </div>

      <div className="mt-8 text-center">
        <Link to="/" className="font-medium text-marca hover:text-marca-escura">
          Voltar ao cardápio
        </Link>
      </div>
    </div>
  );
}
