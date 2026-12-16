/** Development-only fixture: exercises real UI without writing store records. */
import { enviar, registrarExecutores, drenar } from "@/lib/offline";
import { listarFila } from "@/lib/fila-offline";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ModalCobranca } from "@/components/pdv/modal-cobranca";
import { ModalRecibo } from "@/components/recibo/recibo";
import { PainelLateral } from "@/components/pdv/painel-lateral";
import { ProvedorConfirmacao } from "@/components/confirmar";
import { configPadrao } from "@/lib/config";
import type { CobrancaEstado } from "@/lib/cobranca";
import type { ReciboDados } from "@/lib/recibo";
import "@/styles.css";

const query = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
query.setQueryData(["nomes-clientes"], ["Cliente Teste"]);
query.setQueryData(["comandas"], [
  { id: "00000000-0000-4000-8000-000000000001", label: "Cliente Teste", total: 37, discount: 0, opened_at: "2026-12-14T10:00:00Z", fiado: true, fiado_telefone: "", fiado_observacao: "Acertar na sexta", fiado_vencimento: "2026-12-18", order_items: [{ id: "00000000-0000-4000-8000-000000000002", product_id: null, product_name: "Sorvete — Chocolate", unit_price: 18.5, quantity: 2, created_at: "2026-12-14T10:00:00Z", updated_at: "2026-12-14T10:00:00Z" }] },
  { id: "00000000-0000-4000-8000-000000000003", label: "Comanda Salão", total: 10, discount: 0, opened_at: "2026-12-14T10:00:00Z", fiado: false, fiado_telefone: null, fiado_observacao: null, fiado_vencimento: null, order_items: [] },
]);
const inicial: CobrancaEstado = { pagamento: "cash", desconto: 0, descontoAtivo: false, descontoModo: "reais", descontoEntrada: null, dividir: false, partes: [], parcial: null, recebido: null, trocoDoado: false };
function Fixture() {
  const [filaResultado, setFilaResultado] = useState("");
  const [estado, setEstado] = useState(inicial);
  const [cobrando, setCobrando] = useState(false);
  const [recebendo, setRecebendo] = useState(false);
  const [recibo, setRecibo] = useState<ReciboDados | null>(null);
  return <QueryClientProvider client={query}><ProvedorConfirmacao>
    <button onClick={async () => {
      const abertura = "2026-12-14T10:00:00Z";
      const tmpId = "00000000-0000-4000-8000-000000000010";
      await enviar("pedido", { label: "Teste Offline", status: "open", fiado: true, aberto_em: abertura, fiado_observacao: "Teste", items: [{ product_name: "Sorvete", unit_price: 37, quantity: 1 }], payments: [] }, "teste", tmpId);
      await enviar("pedido", { id: tmpId, label: "Teste Offline", status: "paid", fechado_em: "2026-12-18T10:00:00Z", items: [{ product_name: "Sorvete", unit_price: 37, quantity: 1 }], payments: [{ method: "pix", amount: 37 }] }, "quitação teste");
      const fila = listarFila();
      if (fila.length !== 2 || fila[0]?.carga["fiado"] !== true || fila[1]?.carga["fechado_em"] !== "2026-12-18T10:00:00Z") throw new Error("Fila incorreta");
      setFilaResultado("Dois lançamentos guardados offline");
    }}>Testar fila offline</button>
    <button onClick={async () => {
      const cargas: Record<string, unknown>[] = [];
      const executar = async (carga: Record<string, unknown>) => { cargas.push(carga); return { id: "00000000-0000-4000-8000-000000000099" }; };
      registrarExecutores({ pedido: executar, itens: executar, saida: executar });
      const r = await drenar();
      if (r.subiram !== 2 || listarFila().length !== 0 || cargas[1]?.["id"] !== "00000000-0000-4000-8000-000000000099") throw new Error("Sincronização incorreta");
      setFilaResultado("Fila sincronizada em ordem com conta religada");
    }}>Sincronizar fila de teste</button>
    <p role="status">{filaResultado}</p>
    <button onClick={() => { setCobrando(true); setRecebendo(false); }}>Abrir cobrança de teste</button>
    <div className="flex h-[900px] w-[360px] flex-col bg-secondary"><PainelLateral ativa={null} destino={null} onNovoDestino={() => {}} onAbrir={() => { setRecebendo(true); setCobrando(true); }} /></div>
    {cobrando ? <ModalCobranca bruto={37} alvo={recebendo ? "Cliente Teste" : null} estado={estado} set={(p) => setEstado((a) => ({ ...a, ...p }))} pendente={false} onFechar={() => setCobrando(false)} onConfirmar={() => { setCobrando(false); setRecibo({ id: "00000000-0000-4000-8000-000000000001", tipo: "quitacao", label: "Cliente Teste", data: "2026-12-18T10:00:00Z", dataPedido: "2026-12-14T10:00:00Z", itens: [{ nome: "Sorvete — Chocolate", qtd: 2, unitario: 18.5, subtotal: 37 }], bruto: 37, desconto: 0, total: 37, pagamentos: [{ forma: estado.pagamento, valor: 37 }], recebido: 50, troco: 13 }); }} {...(!recebendo ? { onFiado: (d) => { setCobrando(false); if (d.imprimir) setRecibo({ id: "00000000-0000-4000-8000-000000000001", tipo: "fiado", label: d.nome, data: "2026-12-14T10:00:00Z", observacao: d.observacao, vencimento: d.vencimento, itens: [{ nome: "Sorvete — Chocolate", qtd: 2, unitario: 18.5, subtotal: 37 }], bruto: 37, desconto: 0, total: 37, pagamentos: [], recebido: null, troco: null }); } } : {})} /> : null}
    {recibo ? <ModalRecibo dados={recibo} loja={configPadrao} onFechar={() => setRecibo(null)} /> : null}
  </ProvedorConfirmacao></QueryClientProvider>;
}
const route = createRootRoute({ component: Fixture });
const router = createRouter({ routeTree: route });
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
