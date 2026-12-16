import { Link } from "@tanstack/react-router";
import { BookOpen, TriangleAlert } from "lucide-react";
import { brl } from "@/lib/config";

export function PendenciasCaixa({ aberto, contasAbertas, fiados = 0, contasFiadas = 0 }: {
  aberto: number;
  contasAbertas: number;
  fiados?: number;
  contasFiadas?: number;
}) {
  return (
    <div className="mt-4 grid gap-3">
      {contasAbertas > 0 ? (
        <section aria-label="Comandas abertas" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-warning bg-warning-soft px-4 py-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning-foreground" />
            <p className="text-sm font-bold text-warning-foreground">
              R$ {brl(aberto)} ainda a receber em {contasAbertas}{" "}
              {contasAbertas === 1 ? "comanda aberta" : "comandas abertas"} — confira antes de fechar o dia.
            </p>
          </div>
          <Link to="/vendas" className="shrink-0 rounded-lg border border-warning px-3 py-2 text-xs font-black text-warning-foreground focus-visible:outline-2 focus-visible:outline-offset-2">Ver contas</Link>
        </section>
      ) : null}
      {contasFiadas > 0 ? (
        <section aria-label="Fiados a prazo" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <BookOpen className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-sm font-bold">R$ {brl(fiados)} a receber no Caderno de Fiados — {contasFiadas} {contasFiadas === 1 ? "fiado pendente" : "fiados pendentes"}.</p>
              <p className="mt-1 text-xs text-muted-foreground">Não entra no caixa de hoje nem impede o fechamento. O valor entra no dia em que você registrar o pagamento.</p>
            </div>
          </div>
          <Link to="/fiados" className="shrink-0 rounded-lg border border-border px-3 py-2 text-xs font-black focus-visible:outline-2 focus-visible:outline-offset-2">Ver fiados</Link>
        </section>
      ) : null}
    </div>
  );
}