import { test, expect } from "bun:test";
import { configProducao, dadosProducao, normalizarObservacao, observacaoDoPedido, previaDaConta, tipoRecibo, viasDoRecibo } from "../lib/recibo";

const pedido = {
  id: "00000000-0000-4000-8000-000000000123", label: "Mesa 3",
  tipo: "comanda", data: "2026-12-17T12:00:00Z", incremental: true,
  itens: [{ nome: "Açaí · 300 ml · Sem açúcar · Banana", qtd: 2, unitario: 18.5, subtotal: 37 }],
  bruto: 37, desconto: 0, total: 37, pagamentos: [], recebido: null, troco: null,
};

test("novo pedido usa duas vias por padrão e respeita preferência da loja", () => {
  expect(viasDoRecibo(pedido)).toBe("duas");
  expect(viasDoRecibo(pedido, "cozinha")).toBe("cozinha");
  expect(viasDoRecibo(pedido, "cliente")).toBe("cliente");
});
test("quitação não manda produzir novamente, mesmo com preferência de duas vias", () => {
  expect(viasDoRecibo({ ...pedido, tipo: "quitacao" }, "duas")).toBe("cliente");
});
test("recebimento de comanda usa só cliente antes da preferência da loja", () => {
  expect(viasDoRecibo({ ...pedido, tipo: "venda", vias: "cliente" }, "duas")).toBe("cliente");
});
test("diretriz explícita permite reimpressão de produção quando solicitada", () => {
  expect(viasDoRecibo({ ...pedido, tipo: "quitacao", vias: "cozinha" }, "cliente")).toBe("cozinha");
});
test("venda direta mantém duas vias", () => {
  expect(viasDoRecibo({ ...pedido, tipo: "venda" })).toBe("duas");
});
test("prévia da conta mantém desconto e não inventa pagamentos", () => {
  const dados = previaDaConta({ id: pedido.id, label: pedido.label, opened_at: pedido.data,
    desconto: 2, itens: [{ product_name: "Açaí", quantity: 2, unit_price: 18.5 }] });
  expect(dados).toMatchObject({ tipo: "comanda", vias: "cozinha", bruto: 37, desconto: 2,
    total: 35, pagamentos: [], recebido: null, troco: null, dataPedido: pedido.data });
  expect(viasDoRecibo(dados, "duas")).toBe("cozinha");
});
test("prévia de fiado conserva sua identificação e observação", () => {
  expect(previaDaConta({ id: pedido.id, label: pedido.label, fiado: true,
    fiado_observacao: "Volta sexta", fiado_vencimento: "2026-12-18", valor: 20, itens: [] }))
    .toMatchObject({ tipo: "fiado", observacao: "Volta sexta", vencimento: "2026-12-18", total: 20, pagamentos: [] });
});
test("cozinha conserva quantidade e opções, mas nunca recebe valores ou pagamentos", () => {
  expect(dadosProducao(pedido)).toEqual({
    numero: "000123", cliente: "Mesa 3", data: pedido.data, incremental: true,
    itens: [{ produto: "Açaí", opcoes: ["300 ml", "Sem açúcar", "Banana"], quantidade: 2 }],
  });
});
test("reimpressão da produção usa data do pedido em vez da data da quitação", () => {
  expect(dadosProducao({ ...pedido, dataPedido: "2026-12-15T12:00:00Z" }).data).toBe("2026-12-15T12:00:00Z");
});
test("comanda e fiado continuam distintos antes e depois do pagamento", () => {
  expect(tipoRecibo(false, false)).toBe("comanda");
  expect(tipoRecibo(false, true)).toBe("fiado");
  expect(tipoRecibo(true, false)).toBe("venda");
  expect(tipoRecibo(true, true)).toBe("quitacao");
});
test("impressora de comanda começa só cozinha e aceita preferência específica", () => {
  const conta = { id: pedido.id, label: pedido.label, itens: [] };
  expect(previaDaConta(conta).vias).toBe("cozinha");
  expect(previaDaConta(conta, "duas").vias).toBe("duas");
  expect(previaDaConta(conta, "cliente").vias).toBe("cliente");
});
test("fiado mantém prévia do cliente independentemente da preferência da comanda", () => {
  expect(previaDaConta({ id: pedido.id, label: pedido.label, fiado: true, itens: [] }, "cozinha").vias).toBe("cliente");
});

test("produção usa opções legíveis em configurações antigas", () => {
  expect(configProducao()).toEqual({ fonte: "normal", destaqueOpcoes: true, dataHora: true, operador: false });
});
test("produção respeita personalização do Admin inclusive opções desligadas", () => {
  expect(configProducao({ cozinhaFonte: "grande", cozinhaDestaqueOpcoes: false, cozinhaDataHora: false, cozinhaOperador: true })).toEqual({ fonte: "grande", destaqueOpcoes: false, dataHora: false, operador: true });
});

test("observação remove espaços nas bordas e preserva as linhas do preparo", () => {
  expect(normalizarObservacao("  Sem colher\nEntregar separado  ")).toBe("Sem colher\nEntregar separado");
});
test("observação vazia ou ausente vira null", () => {
  for (const valor of [undefined, null, "", " \n\t "]) expect(normalizarObservacao(valor)).toBeNull();
});
test("omitir observação preserva a anterior ao adicionar ou receber", () => {
  expect(observacaoDoPedido(undefined, " Sem açúcar ")).toBe("Sem açúcar");
});
test("enviar observação vazia remove explicitamente a anterior", () => {
  expect(observacaoDoPedido(" ", "Sem açúcar")).toBeNull();
  expect(observacaoDoPedido(null, "Sem açúcar")).toBeNull();
});
test("nova observação substitui a anterior", () => {
  expect(observacaoDoPedido(" Sem colher ", "Sem açúcar")).toBe("Sem colher");
});
test("produção inclui somente observação preenchida do pedido", () => {
  expect(dadosProducao({ ...pedido, observacaoPedido: " Sem colher ", observacao: "Paga sexta" }).observacao).toBe("Sem colher");
  for (const valor of [undefined, null, "", " \n "]) {
    expect(dadosProducao({ ...pedido, observacaoPedido: valor, observacao: "Paga sexta" })).not.toHaveProperty("observacao");
  }
});
test("prévia e reimpressão preservam observação de preparo separada do fiado", () => {
  const dados = previaDaConta({ id: pedido.id, label: pedido.label, fiado: true,
    observacao: " Sem colher ", fiado_observacao: "Paga sexta", itens: [] });
  expect(dados.observacaoPedido).toBe("Sem colher");
  expect(dados.observacao).toBe("Paga sexta");
  expect(dadosProducao(dados).observacao).toBe("Sem colher");
});
