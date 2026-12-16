import { createFileRoute } from "@tanstack/react-router";
import { CadernoFiados } from "@/components/pdv/caderno-fiados";

export const Route = createFileRoute("/_authenticated/fiados")({
  head: () => ({ meta: [
    { title: "Fiados — Gestor Pro" },
    { name: "description", content: "Consulte os fiados da loja, reimprima prévias e registre a quitação dos clientes." },
    { property: "og:title", content: "Fiados — Gestor Pro" },
    { property: "og:description", content: "Caderno de fiados e recebimentos da loja." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CadernoFiados,
});