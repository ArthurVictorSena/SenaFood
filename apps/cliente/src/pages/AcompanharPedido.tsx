import {
  formatarPreco,
  ROTULOS_PAGAMENTO,
  ROTULOS_STATUS,
  type Pedido,
  type StatusPedido,
} from "@senafood/shared";
import { Bike, ChefHat, CircleCheck, CircleX, House, Receipt } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { useRolarParaTopo } from "../hooks/useRolarParaTopo";
import { buscarPedido, ouvirPedido } from "../services/pedidos";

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
  // true quando a última conversa com a API falhou (ela está desligada, por exemplo)
  const [semConexao, setSemConexao] = useState(false);

  // ATUALIZAÇÃO NA HORA, sem recarregar a página:
  // 1. busca o pedido uma vez (para saber se ele existe)
  // 2. abre um "canal" com a API e fica na linha: quando o restaurante muda
  //    o status no painel, a API avisa por esse canal no mesmo instante.
  // (Antes a página perguntava a cada 5 s: "polling". O canal é mais rápido
  //  e só usa a rede quando algo realmente muda.)
  useEffect(() => {
    let cancelado = false;
    let fecharCanal: (() => void) | undefined;
    let novaTentativa: ReturnType<typeof setTimeout> | undefined;

    function conectar() {
      buscarPedido(Number(id))
        .then((encontrado) => {
          if (cancelado) return;
          setPedido(encontrado);
          setSemConexao(false);
          if (!encontrado) return; // não existe: não há o que acompanhar

          fecharCanal = ouvirPedido(
            Number(id),
            // Chegou um aviso: troca o pedido da tela pelo novo
            (atualizado) => setPedido(atualizado),
            (situacao) => {
              setSemConexao(situacao !== "conectado");
              // A API recusou o canal (por exemplo: ela reiniciou, a memória
              // zerou e este pedido sumiu). Começa de novo pelo passo 1, que
              // descobre se o pedido ainda existe.
              if (situacao === "encerrado") {
                fecharCanal?.();
                novaTentativa = setTimeout(conectar, 3000);
              }
            },
          );
        })
        .catch(() => {
          // API desligada: avisa e tenta de novo daqui a 5 s
          if (cancelado) return;
          setSemConexao(true);
          novaTentativa = setTimeout(conectar, 5000);
        });
    }

    conectar();

    // Limpeza: ao sair da página, desliga o canal e as tentativas pendentes
    return () => {
      cancelado = true;
      fecharCanal?.();
      clearTimeout(novaTentativa);
    };
  }, [id]);

  if (pedido === undefined) {
    if (semConexao) {
      return (
        <div className="mx-auto max-w-md px-4 py-24 text-center">
          <h1 className="text-xl font-semibold text-stone-900">
            Não foi possível carregar o pedido
          </h1>
          <p className="mt-2 text-stone-500">
            O servidor não respondeu. Tentando de novo a cada 5 segundos...
          </p>
        </div>
      );
    }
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
  const cancelado = pedido.status === "CANCELADO";

  // Título e mensagem do topo mudam conforme o andamento
  const titulo = cancelado
    ? `Pedido #${pedido.id} cancelado`
    : pedido.status === "ENTREGUE"
      ? `Pedido #${pedido.id} entregue!`
      : `Pedido #${pedido.id} recebido!`;
  const mensagem = cancelado
    ? "Se tiver alguma dúvida, entre em contato com o restaurante."
    : pedido.status === "ENTREGUE"
      ? `Bom apetite, ${primeiroNome}!`
      : `Obrigado, ${primeiroNome}! Esta página se atualiza sozinha conforme o restaurante prepara seu pedido.`;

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
          className={`rounded-full p-3 ${cancelado ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"}`}
        >
          {cancelado ? <CircleX size={40} /> : <CircleCheck size={40} />}
        </motion.div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          {titulo}
        </h1>
        <p className="mt-2 max-w-md text-stone-500">{mensagem}</p>
      </div>

      {/* Perdeu a conexão no meio do caminho: avisa, mas mantém o pedido na tela */}
      {semConexao && (
        <p
          role="status"
          className="mt-6 rounded-lg bg-amber-50 px-4 py-2.5 text-center text-sm text-amber-800"
        >
          Sem conexão com o servidor. O status pode estar desatualizado; tentando de novo...
        </p>
      )}

      {/* ---------- Linha do tempo (não aparece em pedido cancelado) ---------- */}
      <section
        className={`mt-8 rounded-xl bg-white p-5 ring-1 ring-stone-200 sm:p-6 ${cancelado ? "hidden" : ""}`}
      >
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
