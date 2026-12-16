/** Development-only fixture for the real menu and workspace; no store writes. */
import { createRoot } from "react-dom/client";
import { createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ProvedorConfirmacao } from "@/components/confirmar";
import { CadernoFiados } from "@/components/pdv/caderno-fiados";
import { PainelLateral } from "@/components/pdv/painel-lateral";
import "@/styles.css";

const query = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false }, mutations: { networkMode: "offlineFirst" } } });
query.setQueryData(["assinatura"], { pago: true, emDia: true });
query.setQueryData(["comandas"], [
  { id: "00000000-0000-4000-8000-000000000001", label: "Cliente Teste", total: 37, discount: 0, opened_at: "2026-12-14T10:00:00Z", fiado: true, fiado_telefone: "", fiado_observacao: "Acertar na sexta", fiado_vencimento: "2026-12-18", order_items: [{ id: "00000000-0000-4000-8000-000000000002", product_id: null, product_name: "Sorvete — Chocolate", unit_price: 18.5, quantity: 2, created_at: "2026-12-14T10:00:00Z", updated_at: "2026-12-14T10:00:00Z" }] },
  { id: "00000000-0000-4000-8000-000000000003", label: "Comanda Salão", total: 10, discount: 0, opened_at: "2026-12-14T10:00:00Z", fiado: false, fiado_telefone: null, fiado_observacao: null, fiado_vencimento: null, order_items: [] },
]);
const root = createRootRoute({ component: () => <QueryClientProvider client={query}><ProvedorConfirmacao><Outlet /></ProvedorConfirmacao></QueryClientProvider> });
const vendas = createRoute({ getParentRoute: () => root, path: "/vendas", component: () => <AppShell aside={<PainelLateral ativa={null} destino={null} onNovoDestino={() => {}} onAbrir={() => {}} />}><PageHeader title="Vendas" /></AppShell> });
const fiados = createRoute({ getParentRoute: () => root, path: "/fiados", component: CadernoFiados });
const router = createRouter({ routeTree: root.addChildren([vendas, fiados]) });
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);