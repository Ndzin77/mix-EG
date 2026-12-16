import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Loader2, Printer } from "lucide-react";
import { nomesClientes } from "@/lib/vendas.functions";
import type { FiadoEntrada } from "@/lib/fiado";
import { brl } from "@/lib/config";

export function FormFiado({ total, nomeInicial, pendente, onConfirmar, onVoltar }: {
  total: number; nomeInicial: string | null; pendente: boolean;
  onConfirmar: (dados: FiadoEntrada) => void; onVoltar: () => void;
}) {
  const [nome, setNome] = useState(nomeInicial ?? "");
  const [telefone, setTelefone] = useState("");
  const [observacao, setObservacao] = useState("");
  const [vencimento, setVencimento] = useState("");
  const [imprimir, setImprimir] = useState(true);
  const buscar = useServerFn(nomesClientes);
  const nomes = useQuery({ queryKey: ["nomes-clientes"], queryFn: () => buscar(), staleTime: 300_000 });
  const campo = "mt-1 h-12 w-full rounded-xl border-2 border-border bg-card px-3 text-base outline-none focus:border-warning";
  return <form className="space-y-4 px-6 pb-6" onSubmit={(e) => {
    e.preventDefault();
    if (!pendente && nome.trim()) onConfirmar({ nome: nome.trim(), telefone: telefone.trim(), observacao: observacao.trim(), vencimento, imprimir });
  }}>
    <div className="rounded-2xl border border-warning/40 bg-warning-soft p-4">
      <p className="flex items-center gap-2 font-bold"><BookOpen className="size-5" /> Anotar agora, receber depois</p>
      <p className="mt-1 text-sm">R$ {brl(total)} ficam a receber. Nenhum dinheiro entra no caixa agora.</p>
    </div>
    <label className="block text-sm font-bold">Nome do cliente *
      <input autoFocus required maxLength={120} value={nome} list="clientes-fiado" onChange={(e) => setNome(e.target.value)} className={campo} />
    </label>
    <datalist id="clientes-fiado">{(nomes.data ?? []).map((n) => <option key={n} value={n} />)}</datalist>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-sm font-bold">Telefone (opcional)<input type="tel" maxLength={40} value={telefone} onChange={(e) => setTelefone(e.target.value)} className={campo} /></label>
      <label className="block text-sm font-bold">Acerto previsto (opcional)<input type="date" value={vencimento} onChange={(e) => setVencimento(e.target.value)} className={campo} /></label>
    </div>
    <label className="block text-sm font-bold">Observação (opcional)<textarea maxLength={500} value={observacao} onChange={(e) => setObservacao(e.target.value)} className={`${campo} h-20 py-2`} /></label>
    <label className="flex items-center gap-3 rounded-xl bg-secondary/40 p-3 text-sm font-bold"><input type="checkbox" checked={imprimir} onChange={(e) => setImprimir(e.target.checked)} className="size-5" /><Printer className="size-4" /> Abrir prévia para imprimir</label>
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
      <button type="button" disabled={pendente} onClick={onVoltar} className="press rounded-xl px-3 py-4 font-bold text-muted-foreground">Voltar</button>
      <button type="submit" disabled={pendente || !nome.trim()} className="press flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-warning px-3 text-base font-black text-warning-foreground disabled:opacity-50">{pendente ? <Loader2 className="size-5 animate-spin" /> : <BookOpen className="size-5" />}{imprimir ? "Lançar fiado e abrir prévia" : "Lançar fiado"}</button>
    </div>
  </form>;
}
