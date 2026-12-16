import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ModalRecibo } from "@/components/recibo/recibo";
import { cent, resumoCobranca, type CobrancaEstado } from "@/lib/cobranca";
import { useConfig } from "@/lib/config";
import { enviar } from "@/lib/offline";
import type { ReciboDados } from "@/lib/recibo";
import type { listarComandas, PedidoInput } from "@/lib/vendas.functions";
import type { ComandaCard } from "./comum";
import { ModalCobranca } from "./modal-cobranca";
import { PainelLateral } from "./painel-lateral";

const inicial: CobrancaEstado = {
  pagamento: "cash", desconto: 0, descontoAtivo: false, descontoModo: "reais",
  descontoEntrada: null, dividir: false, partes: [], parcial: null,
  recebido: null, trocoDoado: false,
};

/** Dedicated workspace; settlement uses the same order queue and receipt as the PDV. */
export function CadernoFiados() {
  const [config] = useConfig();
  const queryClient = useQueryClient();
  const [conta, setConta] = useState<ComandaCard | null>(null);
  const [estado, setEstado] = useState(inicial);
  const [recibo, setRecibo] = useState<ReciboDados | null>(null);
  const bruto = conta ? cent(conta.itens.reduce((s, i) => s + cent(i.unit_price * i.quantity), 0)) : 0;
  const receber = useMutation({
    mutationFn: async () => {
      if (!conta) throw new Error("Selecione um fiado para receber.");
      const resumo = resumoCobranca(bruto, estado);
      const data = new Date().toISOString();
      const input: PedidoInput = {
        id: conta.id, label: conta.label, status: "paid", fechado_em: data,
        discount: Math.max(0, cent(bruto - resumo.cobrado)),
        payment_method: resumo.partes[0]!.forma,
        payments: resumo.partes.map((p) => ({ method: p.forma, amount: p.valor })),
        received: resumo.recebido,
        items: conta.itens.map((i) => ({
          ...(i.id ? { item_id: i.id } : {}), product_id: i.product_id,
          product_name: i.product_name, unit_price: i.unit_price, quantity: i.quantity,
        })),
      };
      const envio = await enviar<{ recibo: ReciboDados | null }>("pedido", input as unknown as Record<string, unknown>, `a quitação de ${conta.label}`);
      const comprovante: ReciboDados = envio.resultado?.recibo ?? {
        id: conta.id, tipo: "quitacao", label: conta.label, data,
        ...(conta.opened_at ? { dataPedido: conta.opened_at } : {}),
        itens: conta.itens.map((i) => ({ nome: i.product_name, qtd: i.quantity, unitario: i.unit_price, subtotal: cent(i.unit_price * i.quantity) })),
        bruto, desconto: input.discount ?? 0, total: resumo.cobrado,
        pagamentos: resumo.partes.map((p) => ({ forma: p.forma, valor: p.valor })),
        recebido: resumo.recebido, troco: resumo.troco || null,
      };
      return { envio, comprovante, id: conta.id };
    },
    onSuccess: ({ envio, comprovante, id }) => {
      queryClient.setQueryData<Awaited<ReturnType<typeof listarComandas>>>(["comandas"], (a) => (a ?? []).filter((c) => c.id !== id));
      if (!envio.offline) void queryClient.invalidateQueries({ queryKey: ["comandas"] });
      for (const key of ["caixa", "relatorios", "fechamento", "historico"]) void queryClient.invalidateQueries({ queryKey: [key] });
      setConta(null);
      setRecibo(comprovante);
      toast[envio.offline ? "warning" : "success"](envio.offline ? "Sem internet: recebimento guardado no aparelho." : "Fiado recebido. Recibo pronto.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return <AppShell>
    <PageHeader title="Fiados" subtitle="Pedidos a receber e comprovantes dos clientes" />
    <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
      <section aria-label="Caderno de fiados" className="mx-auto flex h-[calc(100dvh-240px)] min-h-[400px] max-w-3xl flex-col overflow-hidden rounded-2xl border border-warning/40 bg-card shadow-sm md:h-[calc(100dvh-130px)]">
        <PainelLateral caderno ativa={conta?.id ?? null} destino={null} onNovoDestino={() => {}} onAbrir={(c) => { setEstado({ ...inicial, desconto: c.desconto ?? 0 }); setConta(c); }} />
      </section>
    </div>
    {conta ? <ModalCobranca bruto={bruto} alvo={conta.label} estado={estado} set={(p) => setEstado((a) => ({ ...a, ...p }))} pendente={receber.isPending} onFechar={() => { if (!receber.isPending) setConta(null); }} onConfirmar={() => receber.mutate()} /> : null}
    {recibo ? <ModalRecibo dados={recibo} loja={config} onFechar={() => setRecibo(null)} /> : null}
  </AppShell>;
}