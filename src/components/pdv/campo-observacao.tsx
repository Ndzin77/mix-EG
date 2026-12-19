import { MessageSquareText } from "lucide-react";

/** Opcional e recolhido: o atendimento rápido continua em um toque. */
export function CampoObservacao({ valor, onChange, disabled = false }: {
  valor: string; onChange: (valor: string) => void; disabled?: boolean;
}) {
  return <details open={valor ? true : undefined} className="rounded-xl border border-border bg-secondary/20">
    <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3 py-2 text-sm font-bold text-foreground">
      <MessageSquareText className="size-4 shrink-0 text-primary" />
      Observações do pedido <span className="ml-auto text-xs font-normal text-muted-foreground">Opcional</span>
    </summary>
    <div className="px-3 pb-3">
      <label className="block text-xs text-muted-foreground">Orientações para preparo ou entrega
        <textarea aria-label="Observações do pedido" maxLength={500} rows={3} value={valor} disabled={disabled}
          onChange={(e) => onChange(e.target.value)} placeholder="Ex.: sem colher, entregar separado…"
          className="mt-2 w-full resize-y rounded-lg border-2 border-border bg-card p-3 text-base text-foreground outline-none transition-colors focus:border-primary disabled:opacity-50" />
      </label>
      <p className="mt-1 text-xs text-muted-foreground">Será impressa nas vias do pedido. <span className="float-right tabular-nums">{valor.length}/500</span></p>
    </div>
  </details>;
}