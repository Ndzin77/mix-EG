/** Fixture de desenvolvimento: pendências simuladas, sem acesso à loja. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { PendenciasCaixa } from "@/components/caixa/pendencias-caixa";
import { resumirPendencias } from "@/lib/fiado";
import "@/styles.css";

function CaixaTeste() {
  const [cenario, setCenario] = useState("fiado");
  const pedidos = cenario === "vazio" ? [] : cenario === "fiado" ? [{ total: 54, fiado: true }] : [{ total: 54, fiado: true }, { total: 10.3, fiado: false }];
  return <main className="mx-auto max-w-5xl p-4">
    <h1 className="text-2xl font-bold">Caixa de teste</h1>
    <div className="mt-4 flex flex-wrap gap-3">
      <button onClick={() => setCenario("fiado")}>Somente fiado</button>
      <button onClick={() => setCenario("misto")}>Comanda e fiado</button>
      <button onClick={() => setCenario("vazio")}>Sem pendências</button>
    </div>
    <PendenciasCaixa {...resumirPendencias(pedidos)} />
  </main>;
}
const root = createRootRoute({ component: Outlet });
const caixa = createRoute({ getParentRoute: () => root, path: "/caixa", component: CaixaTeste });
const fiados = createRoute({ getParentRoute: () => root, path: "/fiados", component: () => <h1>Caderno de Fiados</h1> });
const vendas = createRoute({ getParentRoute: () => root, path: "/vendas", component: () => <h1>Comandas do salão</h1> });
const router = createRouter({ routeTree: root.addChildren([caixa, fiados, vendas]) });
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);