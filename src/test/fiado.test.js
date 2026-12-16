import { test, expect } from "bun:test";
import { valorFiado, situacaoFiado, resumirPendencias } from "../lib/fiado";
import { somarFormas } from "../lib/pagamentos";

test("fiado mantém total de múltiplos itens em centavos", () => {
  expect(valorFiado([{ unit_price: 10.25, quantity: 2 }, { unit_price: 5.5, quantity: 3 }])).toBe(37);
});
test("desconto do fiado é preservado no valor a receber", () => {
  expect(valorFiado([{ unit_price: 10.25, quantity: 2 }], 2.5)).toBe(18);
});
test("peso arredonda por linha igual ao comprovante", () => {
  expect(valorFiado([{ unit_price: 45, quantity: 0.352 }, { unit_price: 45, quantity: 0.333 }])).toBe(30.83);
});
test("nenhum total negativo em fiado", () => {
  expect(valorFiado([{ unit_price: 1, quantity: 1 }], 2)).toBe(0);
});
test("vencimento é calendário de acerto, não cronômetro de preparo", () => {
  expect(situacaoFiado("2026-12-13", "2026-12-14")).toEqual({ rotulo: "Vencido", atrasado: true });
  expect(situacaoFiado("2026-12-14", "2026-12-14")).toEqual({ rotulo: "Vence hoje", atrasado: false });
  expect(situacaoFiado(null, "2026-12-14")).toEqual({ rotulo: "A pagar", atrasado: false });
});
test("quitação dividida registra somente as formas reais do recebimento", () => {
  const formas = somarFormas([{ id: "p", total: 37, payment_method: "pix", payment_method_2: null, amount_2: 0 }], [{ order_id: "p", method: "pix", amount: 20 }, { order_id: "p", method: "cash", amount: 17 }]);
  expect(formas.pix).toBe(20); expect(formas.cash).toBe(17);
  expect(Object.values(formas).reduce((s, v) => s + v, 0)).toBe(37);
});

test("fiado de 54 reais não gera alerta de comanda do salão", () => {
  expect(resumirPendencias([{ total: 54, fiado: true }])).toEqual({ aberto: 0, contasAbertas: 0, fiados: 54, contasFiadas: 1 });
});
test("caixa separa comandas antigas sem flag e fiados em centavos", () => {
  expect(resumirPendencias([{ total: 10.1, fiado: false }, { total: "0.20", fiado: null }, { total: 54, fiado: true }])).toEqual({ aberto: 10.3, contasAbertas: 2, fiados: 54, contasFiadas: 1 });
});
test("nenhuma pendência retorna ambos os grupos zerados", () => {
  expect(resumirPendencias([])).toEqual({ aberto: 0, contasAbertas: 0, fiados: 0, contasFiadas: 0 });
});
