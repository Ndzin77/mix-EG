import { z } from "zod";
import { arred, eixo, naLoja, type Intervalo } from "./relatorios";
const numero = z.coerce.number().finite();
export const resumoFinanceiroSchema = z.object({
  entradas: numero, vendas: numero, descontos: numero, formas: z.record(numero), saidas: numero,
  saidasDinheiro: numero, saidasPorCategoria: z.record(numero), saidasPorOrigem: z.record(numero),
  abertas: numero, totalAberto: numero, fiadosAbertos: numero, totalFiadoAberto: numero,
  timeline: z.array(z.object({ at: z.string(), entrada: numero, saida: numero, vendas: numero })),
  items: z.array(z.object({ product_name: z.string(), name: z.string(), quantity: numero, subtotal: numero })),
});
export type ResumoFinanceiro = z.infer<typeof resumoFinanceiroSchema>;
export function serieFinanceira(r: ResumoFinanceiro, intervalo: Intervalo, offset: number) {
  const { rotulos, indice } = eixo(intervalo, offset);
  const serie = rotulos.map(rotulo => ({ rotulo, entrada: 0, saida: 0 }));
  for (const t of r.timeline) { const alvo = serie[indice(new Date(t.at))]; if (alvo) { alvo.entrada += Math.round(t.entrada * 100); alvo.saida += Math.round(t.saida * 100); } }
  return serie.map(s => ({ ...s, entrada: s.entrada / 100, saida: s.saida / 100 }));
}
/** Histórico de recebimentos: não promete demanda futura nem conta fiado em aberto. */
export function horariosDePico(r: ResumoFinanceiro, offset: number) {
  const horas = Array.from({ length: 24 }, (_, hora) => ({ hora, vendas: 0, valor: 0 }));
  for (const t of r.timeline) { const h = horas[naLoja(t.at, offset).getUTCHours()]; if (h) { h.vendas += t.vendas; h.valor += Math.round(t.entrada * 100); } }
  return horas.map(h => ({ ...h, valor: arred(h.valor / 100) })).sort((a,b) => b.vendas-a.vendas || a.hora-b.hora);
}
export const contadoSchema = z.number().finite().min(0).max(999999999999.99).refine(n => Math.abs(n*100-Math.round(n*100))<0.001, "Use no máximo duas casas decimais");
export function lerContagem(texto: string): number | null {
  if (!/^\d+(?:,\d{1,2})?$/.test(texto.trim())) return null;
  const valor = Number(texto.trim().replace(",", "."));
  return contadoSchema.safeParse(valor).success ? valor : null;
}
