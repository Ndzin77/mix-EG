/** Fixture isolada: usa o editor real sem autenticação nem gravação na loja. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { CartaoRecibo } from "@/components/admin/cartao-recibo";
import { CampoObservacao } from "@/components/pdv/campo-observacao";
import { FolhaProducao, FolhaRecibo } from "@/components/recibo/recibo";
import { configPadrao } from "@/lib/config";
import type { ReciboDados } from "@/lib/recibo";

function Fixture() {
  const [observacao, setObservacao] = useState("");
  const dados: ReciboDados = {
    id: "00000000-0000-4000-8000-000000000123", label: "Mesa de teste",
    tipo: "comanda", data: "2026-12-17T12:00:00Z", observacaoPedido: observacao,
    itens: [{ nome: "Açaí", qtd: 1, unitario: 20, subtotal: 20 }],
    bruto: 20, desconto: 0, total: 20, pagamentos: [], recebido: null, troco: null,
  };
  return <main className="mx-auto max-w-5xl space-y-5 p-5">
    <h1 className="text-2xl font-bold">Impressão de teste sem acesso à loja</h1>
    <CartaoRecibo />
    <CampoObservacao valor={observacao} onChange={setObservacao} />
    <div data-testid="vias-observacao" className="flex flex-wrap gap-5">
      <FolhaRecibo dados={dados} loja={configPadrao} formato="bobina" />
      <FolhaProducao dados={dados} loja={configPadrao} formato="bobina" />
    </div>
    <Toaster />
  </main>;
}

const container = document.createElement("div");
document.body.replaceChildren(container);
createRoot(container).render(<QueryClientProvider client={new QueryClient()}><Fixture /></QueryClientProvider>);