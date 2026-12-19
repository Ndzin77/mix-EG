import type { ReciboConfig } from "@/lib/config";
import type { FormaBanco } from "@/lib/pagamentos";

export type ItemRecibo = {
  nome: string;
  qtd: number;
  unitario: number;
  subtotal: number;
};

export type ParteRecibo = { forma: FormaBanco; valor: number };

/** Tudo que o papel precisa mostrar, já pronto — a tela só desenha. */
export type ReciboDados = {
  tipo?: "venda" | "comanda" | "fiado" | "quitacao";
  /** Diretriz da operação, antes da preferência geral da loja. */
  vias?: ViasRecibo;
  /** Adição a uma conta: cozinha recebe apenas os itens deste lançamento. */
  incremental?: boolean;
  dataPedido?: string;
  observacao?: string | null;
  /** Orientações de preparo, separadas das informações financeiras do fiado. */
  observacaoPedido?: string | null;
  vencimento?: string | null;
  id: string;
  label: string;
  /** quem atendeu, quando a loja quiser imprimir isso */
  operador?: string;
  /** ISO da hora do fechamento */
  data: string;
  itens: ItemRecibo[];
  bruto: number;
  desconto: number;
  total: number;
  pagamentos: ParteRecibo[];
  recebido: number | null;
  troco: number | null;
};

export type FormatoRecibo = "bobina" | "a4";
export type ViasRecibo = "duas" | "cliente" | "cozinha";

export function tipoRecibo(pago: boolean, fiado: boolean): NonNullable<ReciboDados["tipo"]> {
  return pago ? (fiado ? "quitacao" : "venda") : (fiado ? "fiado" : "comanda");
}

/** Receber uma conta não gera nova produção por padrão. */
export function viasDoRecibo(dados: ReciboDados, preferencia?: ViasRecibo): ViasRecibo {
  return dados.vias ?? (dados.tipo === "quitacao" ? "cliente" : preferencia ?? "duas");
}

/** Compartilhada pelo cartão e pelos detalhes; conferir nunca registra pagamento. */
export function previaDaConta(conta: {
  id: string; label: string; fiado?: boolean; opened_at?: string | null;
  valor?: number; desconto?: number;
  observacao?: string | null;
  fiado_observacao?: string | null; fiado_vencimento?: string | null;
  itens: { product_name: string; quantity: number; unit_price: number }[];
}, viasComanda: ViasRecibo = "cozinha"): ReciboDados {
  const itens = conta.itens.map((i) => ({
    nome: i.product_name, qtd: i.quantity, unitario: i.unit_price,
    subtotal: Math.round(i.quantity * i.unit_price * 100) / 100,
  }));
  const bruto = Math.round(itens.reduce((s, i) => s + i.subtotal, 0) * 100) / 100;
  const desconto = conta.desconto ?? 0;
  const data = conta.opened_at ?? new Date().toISOString();
  return {
    id: conta.id, label: conta.label, tipo: conta.fiado ? "fiado" : "comanda", vias: conta.fiado ? "cliente" : viasComanda,
    data, dataPedido: data, observacao: conta.fiado_observacao ?? null,
    observacaoPedido: normalizarObservacao(conta.observacao),
    vencimento: conta.fiado_vencimento ?? null, itens, bruto, desconto,
    total: conta.valor ?? Math.max(0, Math.round((bruto - desconto) * 100) / 100),
    pagamentos: [], recebido: null, troco: null,
  };
}

/** Modelo deliberadamente sem nenhum campo financeiro. Preserva opções no rótulo. */
export function dadosProducao(dados: ReciboDados) {
  return {
    numero: numeroRecibo(dados.id), cliente: dados.label,
    data: dados.dataPedido ?? dados.data, incremental: dados.incremental === true,
    ...(normalizarObservacao(dados.observacaoPedido) ? { observacao: normalizarObservacao(dados.observacaoPedido) } : {}),
    itens: dados.itens.map((i) => {
      const [produto, ...opcoes] = i.nome.split(" · ");
      return { produto: produto || i.nome, opcoes, quantidade: i.qtd };
    }),
  };
}

export function normalizarObservacao(valor?: string | null): string | null {
  return valor?.trim() || null;
}

/** Omitir preserva; enviar vazio remove explicitamente. */
export function observacaoDoPedido(valor: string | null | undefined, anterior?: string | null): string | null {
  return normalizarObservacao(valor === undefined ? anterior : valor);
}

/** Nº curto para o cliente conferir sem ler um UUID inteiro. */
export const numeroRecibo = (id: string) => id.replace(/-/g, "").slice(-6).toUpperCase();

export function dataHora(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Defaults also apply to stores with older saved preferences. */
export function configProducao(config?: Partial<ReciboConfig>) {
  return {
    fonte: config?.cozinhaFonte ?? "normal",
    destaqueOpcoes: config?.cozinhaDestaqueOpcoes ?? true,
    dataHora: config?.cozinhaDataHora ?? true,
    operador: config?.cozinhaOperador ?? false,
  };
}
