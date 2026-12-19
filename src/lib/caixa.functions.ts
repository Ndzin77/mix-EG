import { lerPaginas } from "./paginacao.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { contadoSchema } from "./financeiro";
import { exigirAssinatura } from "@/lib/assinatura-guard";
import { tenantDoUsuario } from "@/lib/auth-middleware";
import { arred, faixaDaLoja } from "@/lib/relatorios";
import { somarFormas, type PedidoBase, type ParteBanco } from "@/lib/pagamentos";

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const periodo = z.object({
  de: dia.optional(),
  ate: dia.optional(),
  offsetMin: z.number().int().min(-900).max(900).default(0),
});

const ajuste = z.object({
  kind: z.enum(["entrada", "saida"]),
  amount: z.number().positive("Valor precisa ser maior que zero"),
  note: z.string().trim().max(80).optional().nullable(),
  occurred_at: z.string().optional(),
});

/** Ajustes de gaveta (entrada/saída de dinheiro físico) do período. */
export const listarAjustesGaveta = createServerFn({ method: "GET" })
  .middleware([exigirAssinatura])
  .inputValidator((input: unknown) => periodo.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    const { inicio, fim } = faixaDaLoja(data.de, data.ate, data.offsetMin);
    const { data: linhas, error } = await lerPaginas((de,ate) => context.supabase
      .from("cash_moves")
      .select("id, kind, amount, note, occurred_at")
      .gte("occurred_at", inicio)
      .lt("occurred_at", fim)
      .order("occurred_at", { ascending: false }).order("id").range(de,ate));
    if (error) throw new Error(error.message);
    return (linhas ?? []).map((l) => ({
      id: l.id as string,
      kind: (l.kind ?? "entrada") as "entrada" | "saida",
      amount: arred(Number(l.amount ?? 0)),
      note: (l.note ?? "") as string,
      occurred_at: l.occurred_at as string,
    }));
  });

/** Quanto de dinheiro físico sobrou de tudo o que aconteceu ANTES do período:
 *  vendas em dinheiro − saídas em dinheiro + entradas de gaveta − retiradas.
 *  É esse número que faz o caixa de hoje já abrir com o troco de ontem. */
export const saldoGavetaAnterior = createServerFn({ method: "GET" })
  .middleware([exigirAssinatura])
  .inputValidator((input: unknown) => periodo.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    const { inicio } = faixaDaLoja(data.de, data.ate, data.offsetMin);
    const { supabase } = context;

    const { data: saldo, error } = await supabase.rpc("cash_balance", { p_before: inicio });
    if (error) throw new Error(error.message);
    return { saldo: arred(Number(saldo)) };
  });

/** Lança dinheiro que entrou na gaveta (troco inicial, aporte) ou que saiu
 *  dela (sangria, depósito). Não é faturamento nem despesa: só gaveta. */
export const salvarAjusteGaveta = createServerFn({ method: "POST" })
  .middleware([exigirAssinatura])
  .inputValidator((input: unknown) => ajuste.parse(input))
  .handler(async ({ data, context }) => {
    const tenant = await tenantDoUsuario(context);
    const { data: nova, error } = await context.supabase
      .from("cash_moves")
      .insert({
        tenant_id: tenant,
        kind: data.kind,
        amount: data.amount,
        note: data.note?.trim() || null,
        occurred_at: data.occurred_at ?? new Date().toISOString(),
        created_by: context.userId,
      })
      .select("id, kind, amount, note, occurred_at")
      .single();
    if (error) throw new Error(error.message);
    return { ...nova, amount: arred(Number(nova.amount ?? 0)) };
  });

/** Desfaz um ajuste lançado por engano. */
export const excluirAjusteGaveta = createServerFn({ method: "POST" })
  .middleware([exigirAssinatura])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: apagadas, error } = await context.supabase
      .from("cash_moves")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error) throw new Error(error.message);
    if (!apagadas?.length) throw new Error("Não foi possível desfazer esse lançamento.");
    return { ok: true };
  });

/** O servidor calcula o esperado; o cliente informa somente a contagem. */
export const registrarFechamento = createServerFn({ method: "POST" })
  .middleware([exigirAssinatura])
  .inputValidator((input: unknown) => periodo.extend({ de:dia, ate:dia, contado:contadoSchema, nota:z.string().trim().max(500).default(""), operacao:z.string().uuid() }).parse(input))
  .handler(async ({data,context}) => {
    const tenant = await tenantDoUsuario(context);
    const {inicio,fim} = faixaDaLoja(data.de,data.ate,data.offsetMin);
    const existente = await context.supabase.from("cash_closings").select("*").eq("client_op_id",data.operacao).maybeSingle();
    if (existente.error) throw new Error(existente.error.message);
    if (existente.data) return existente.data;
    const resultado = await context.supabase.from("cash_closings").insert({ tenant_id:tenant, created_by:context.userId, period_start:inicio,period_end:fim,cutoff_at:fim,counted:data.contado,expected:0,difference:0,note:data.nota||null,client_op_id:data.operacao }).select("*").single();
    if (resultado.error?.code === "23505") {
      const repetido = await context.supabase.from("cash_closings").select("*").eq("client_op_id",data.operacao).single();
      if (repetido.error) throw new Error(repetido.error.message);
      return repetido.data;
    }
    if (resultado.error) throw new Error(resultado.error.message);
    return resultado.data;
  });
export const listarFechamentos = createServerFn({method:"GET"})
  .middleware([exigirAssinatura])
  .inputValidator((input:unknown)=>periodo.parse(input??{}))
  .handler(async ({data,context})=> {
    const {inicio,fim} = faixaDaLoja(data.de,data.ate,data.offsetMin);
    const r = await context.supabase.from("cash_closings").select("*").gte("period_start",inicio).lt("period_start",fim).order("created_at",{ascending:false}).limit(20);
    if(r.error) throw new Error(r.error.message);
    return r.data??[];
  });
