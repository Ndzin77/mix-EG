/** Fiado é dívida pendente, nunca uma entrada de dinheiro. */
export type FiadoEntrada = {
  nome: string;
  telefone: string;
  observacao: string;
  vencimento: string;
  imprimir: boolean;
};

export function situacaoFiado(vencimento: string | null | undefined, hoje: string) {
  if (!vencimento) return { rotulo: "A pagar", atrasado: false };
  if (vencimento < hoje) return { rotulo: "Vencido", atrasado: true };
  if (vencimento === hoje) return { rotulo: "Vence hoje", atrasado: false };
  return { rotulo: "A pagar", atrasado: false };
}

export function valorFiado(itens: { unit_price: number; quantity: number }[], desconto = 0) {
  return Math.max(0, itens.reduce((s, i) => s + Math.round(i.unit_price * i.quantity * 100), 0) - Math.round(desconto * 100)) / 100;
}

/** Separa pendências; nenhuma delas representa dinheiro já recebido. */
export function resumirPendencias(pedidos: { total: number | string | null; fiado: boolean | null }[]) {
  let aberto = 0;
  let contasAbertas = 0;
  let fiados = 0;
  let contasFiadas = 0;
  for (const pedido of pedidos) {
    const centavos = Math.round(Number(pedido.total ?? 0) * 100);
    if (pedido.fiado) {
      fiados += centavos;
      contasFiadas++;
    } else {
      aberto += centavos;
      contasAbertas++;
    }
  }
  return { aberto: aberto / 100, contasAbertas, fiados: fiados / 100, contasFiadas };
}
