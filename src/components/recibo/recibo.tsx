import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { brl, reciboPadrao, type Config, type ReciboConfig } from "@/lib/config";
import { useImagem } from "@/lib/imagens";
import { rotuloForma } from "@/lib/relatorios";
import { cn } from "@/lib/utils";
import { configProducao, dadosProducao, viasDoRecibo, dataHora, numeroRecibo, type ViasRecibo, type FormatoRecibo, type ReciboDados } from "@/lib/recibo";

const escalas: Record<ReciboConfig["fonte"], { bobina: string; a4: string }> = {
  pequena: { bobina: "text-[10px]", a4: "text-[12px]" },
  normal: { bobina: "text-[12px]", a4: "text-[14px]" },
  grande: { bobina: "text-[14px]", a4: "text-[16px]" },
};

/** O papel em si — desenhado igual na tela e na impressora, do jeito que a
 *  loja configurou no Admin. */
export function FolhaRecibo({
  dados,
  loja,
  formato,
}: {
  dados: ReciboDados;
  loja: Config;
  formato: FormatoRecibo;
}) {
  const cfg = { ...reciboPadrao, ...(loja.recibo ?? {}) };
  /* O botão do modal manda no papel; a preferência da loja decide a bobina. */
  const largura = formato === "a4" ? "a4" : cfg.largura === "58mm" ? "58mm" : "80mm";
  const bobina = largura !== "a4";
  const logo = useImagem(loja.logoUrl);
  const cabecalho =
    (cfg.mostrarLogo ? 1 : 0) +
    (cfg.mostrarNome ? 1 : 0) +
    (cfg.mostrarTelefone && loja.telefone ? 1 : 0);

  return (
    <div
      data-largura={largura}
      className={cn(
        "recibo-folha mx-auto bg-white text-black",
        bobina ? "p-2 leading-snug" : "w-full max-w-[210mm] p-5",
        largura === "58mm" && "w-[58mm]",
        largura === "80mm" && "w-[80mm]",
        bobina ? escalas[cfg.fonte].bobina : escalas[cfg.fonte].a4,
      )}
    >
      {cabecalho > 0 ||
      cfg.mostrarEndereco ||
      cfg.mostrarCnpj ||
      cfg.mostrarRedes ||
      cfg.textoCabecalho ? (
        <div className="flex flex-col items-center gap-2 text-center">
          {cfg.mostrarLogo && logo ? (
            <img
              src={logo}
              alt=""
              style={{ height: cfg.tamanhoLogo, width: cfg.tamanhoLogo }}
              className="object-contain"
            />
          ) : null}
          {cfg.mostrarNome ? (
            <p className={cn("font-black uppercase leading-tight", bobina ? "text-sm" : "text-xl")}>
              {loja.nomeLoja}
            </p>
          ) : null}
          {cfg.mostrarCnpj && cfg.cnpj ? <p className="text-[11px]">CNPJ {cfg.cnpj}</p> : null}
          {cfg.mostrarTelefone && loja.telefone ? (
            <p className="text-[11px]">Tel. {loja.telefone}</p>
          ) : null}
          {cfg.mostrarEndereco && loja.endereco ? (
            <p className="text-[11px]">{loja.endereco}</p>
          ) : null}
          {cfg.mostrarRedes && cfg.redes ? <p className="text-[11px]">{cfg.redes}</p> : null}
          {cfg.textoCabecalho ? (
            <p className="whitespace-pre-line text-[11px]">{cfg.textoCabecalho}</p>
          ) : null}
        </div>
      ) : null}

      <div className="my-3 border-t border-dashed border-black/40" />

      {dados.tipo === "comanda" ? <div className="mb-3 border-2 border-black p-2 text-center"><p className="text-sm font-black">COMPROVANTE DE COMANDA</p><p className="text-xs font-bold">A PAGAR — NÃO COMPROVA PAGAMENTO</p>{dados.incremental ? <p className="text-xs font-bold">ITENS ADICIONADOS NESTE LANÇAMENTO</p> : null}</div> : null}
      {dados.tipo === "fiado" || dados.tipo === "quitacao" ? (
        <div className="mb-3 border-2 border-black p-2 text-center">
          <p className="text-sm font-black">{dados.tipo === "fiado" ? "PRÉVIA DE PEDIDO — FIADO" : "RECIBO DE QUITAÇÃO"}</p>
          <p className="text-xs font-bold">{dados.tipo === "fiado" ? "PENDENTE — NÃO COMPROVA PAGAMENTO" : "CONTA PAGA"}</p>
        </div>
      ) : null}
      {cfg.mostrarNumero || cfg.mostrarDataHora ? (
        <div className="flex justify-between text-[11px]">
          <span>{cfg.mostrarNumero ? `Recibo nº ${numeroRecibo(dados.id)}` : ""}</span>
          <span>{cfg.mostrarDataHora ? dataHora(dados.data) : ""}</span>
        </div>
      ) : null}
      <p className="text-[11px]">Cliente / conta: {dados.label}</p>
      {cfg.mostrarOperador && dados.operador ? (
        <p className="text-[11px]">Operador: {dados.operador}</p>
      ) : null}

      <div className="my-3 border-t border-dashed border-black/40" />

      {dados.tipo === "quitacao" && dados.dataPedido ? <p className="mb-2 text-[11px]">Pedido: {dataHora(dados.dataPedido)} · Pagamento: {dataHora(dados.data)}</p> : null}
      {dados.vencimento ? <p className="text-[11px]">Acerto previsto: {dados.vencimento.split("-").reverse().join("/")}</p> : null}
      {dados.observacao ? <p className="mb-2 whitespace-pre-line text-[11px]">{dados.observacao}</p> : null}
      {dados.observacaoPedido?.trim() ? <div className="my-3 break-words border-2 border-current p-2 text-xs"><strong>OBSERVAÇÕES DO PEDIDO</strong><p className="mt-1 whitespace-pre-wrap">{dados.observacaoPedido}</p></div> : null}
      <table className="w-full table-fixed">
        <thead>
          <tr className="text-left text-[10px] uppercase tracking-wide">
            <th className="pb-1">Item</th>
            <th className="whitespace-nowrap pb-1 text-right">Qtd</th>
            {cfg.mostrarUnitario ? <th className="whitespace-nowrap pb-1 text-right">Unit.</th> : null}
            <th className="whitespace-nowrap pb-1 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {dados.itens.map((i, k) => (
            <tr key={`${i.nome}-${k}`} className="align-top">
              <td className="break-words py-0.5 pr-2">{i.nome}</td>
              <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{i.qtd}</td>
              {cfg.mostrarUnitario ? (
                <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{brl(i.unitario)}</td>
              ) : null}
              <td className="whitespace-nowrap py-0.5 text-right tabular-nums">{brl(i.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="my-3 border-t border-dashed border-black/40" />

      <div className="space-y-0.5 tabular-nums">
        {cfg.mostrarDesconto && dados.desconto > 0 ? (
          <>
            <Linha rotulo="Subtotal" valor={dados.bruto} />
            <Linha rotulo="Desconto" valor={-dados.desconto} />
          </>
        ) : dados.total > dados.bruto + 0.005 ? (
          /* Pagou mais do que os produtos: o papel mostra de onde veio a sobra. */
          <>
            <Linha rotulo="Subtotal" valor={dados.bruto} />
            <Linha rotulo="Acréscimo" valor={Math.round((dados.total - dados.bruto) * 100) / 100} />
          </>
        ) : null}

        <div className="flex justify-between pt-1 text-base font-black">
          <span>{dados.tipo === "fiado" || dados.tipo === "comanda" ? "TOTAL A PAGAR" : "TOTAL"}</span>
          <span>R$ {brl(dados.total)}</span>
        </div>
        {cfg.mostrarPagamentos
          ? dados.pagamentos.map((p, k) => (
              <Linha key={k} rotulo={rotuloForma[p.forma] ?? p.forma} valor={p.valor} />
            ))
          : null}
        {cfg.mostrarRecebido && dados.recebido !== null ? (
          <Linha rotulo="Recebido" valor={dados.recebido} />
        ) : null}
        {cfg.mostrarTroco && dados.troco ? <Linha rotulo="Troco" valor={dados.troco} /> : null}
      </div>

      <div className="my-3 border-t border-dashed border-black/40" />

      {dados.tipo === "fiado" ? <div className="mb-4 mt-6 text-center text-[11px]"><p>________________________________</p><p>Assinatura do cliente</p><p className="mt-2 font-bold">PENDENTE DE PAGAMENTO</p></div> : null}
      {loja.mensagemRecibo ? (
        <p className="whitespace-pre-line text-center text-[11px]">{loja.mensagemRecibo}</p>
      ) : null}
      {cfg.mostrarAgradecimento ? (
        <p className="mt-1 text-center text-[9px] uppercase tracking-widest text-black/50">
          Documento não fiscal
        </p>
      ) : null}
      {cfg.assinatura ? (
        <div className="mt-8 text-center">
          <div className="mx-auto w-4/5 border-t border-black/60" />
          <p className="mt-1 text-[10px]">Assinatura</p>
        </div>
      ) : null}
      {cfg.linhasBrancas > 0 ? (
        <div aria-hidden style={{ height: `${cfg.linhasBrancas * 14}px` }} />
      ) : null}
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="flex justify-between">
      <span>{rotulo}</span>
      <span>R$ {brl(valor)}</span>
    </div>
  );
}

/** Papel da bancada: identidade e montagem, nunca valores financeiros. */
export function FolhaProducao({ dados, loja, formato }: { dados: ReciboDados; loja: Config; formato: FormatoRecibo }) {
  const p = dadosProducao(dados);
  const cfg = configProducao(loja.recibo);
  const largura = formato === "a4" ? "a4" : loja.recibo?.largura === "58mm" ? "58mm" : "80mm";
  return <section aria-label="Via da cozinha" data-largura={largura} className={cn("recibo-folha recibo-producao mx-auto bg-white p-5 text-black", largura === "a4" ? "w-full max-w-[210mm]" : largura === "58mm" ? "w-[58mm]" : "w-[80mm]")}>
    <p className="border-y-2 border-black py-2 text-center text-sm font-black uppercase">Via da produção / cozinha</p>
    {p.incremental ? <p className="mt-2 text-center text-sm font-black">ADIÇÃO — SOMENTE NOVOS ITENS</p> : null}
    <p className="mt-4 text-2xl font-black leading-tight">Pedido #{p.numero}</p>
    <h3 className="mt-2 break-words text-3xl font-black uppercase leading-tight">{p.cliente}</h3>
    {cfg.dataHora ? <p className="my-3 text-xs">Lançado: {dataHora(p.data)}</p> : null}
    {cfg.operador && dados.operador ? <p className="my-3 text-xs">Operador: {dados.operador}</p> : null}
    <ul className="space-y-4 border-y-2 border-black py-4">
      {p.itens.map((i, k) => <li key={k} className="recibo-item grid grid-cols-[20px_minmax(0,1fr)] gap-2">
        <span aria-hidden="true" className="mt-1 size-4 border-2 border-black" />
        <div className="min-w-0 break-words"><p className={cn("font-black leading-tight", cfg.fonte === "pequena" ? "text-base" : cfg.fonte === "grande" ? "text-xl" : "text-lg")}>{i.quantidade} × {i.produto}</p>
          {i.opcoes.length ? <ul className={cn("mt-2 space-y-1 text-sm", cfg.destaqueOpcoes ? "border-l-2 border-foreground pl-2 font-bold" : "font-normal")}>{i.opcoes.map((opcao, n) => <li key={n}>{opcao}</li>)}</ul> : null}
        </div>
      </li>)}
    </ul>
    <p className="mt-4 text-xs font-bold">Conferir os itens antes de entregar.</p>
    {p.observacao ? <div className="mt-4 break-words border-2 border-current p-3"><p className="text-sm font-black">OBSERVAÇÕES DO PEDIDO</p><p className="mt-2 whitespace-pre-wrap text-base font-bold">{p.observacao}</p></div> : null}
  </section>;
}

function Vias({ dados, loja, formato, vias }: { dados: ReciboDados; loja: Config; formato: FormatoRecibo; vias: ViasRecibo }) {
  return <>
    {vias !== "cozinha" ? <div className={vias === "duas" ? "recibo-via-cliente" : ""}><FolhaRecibo dados={dados} loja={loja} formato={formato} /></div> : null}
    {vias !== "cliente" ? <FolhaProducao dados={dados} loja={loja} formato={formato} /> : null}
  </>;
}

/** Pré-visualização + impressão. Bobina por padrão, A4 num toque. */
export function ModalRecibo({
  dados,
  loja,
  onFechar,
}: {
  dados: ReciboDados;
  loja: Config;
  onFechar: () => void;
}) {
  const [formato, setFormato] = useState<FormatoRecibo>(
    (loja.recibo ?? reciboPadrao).largura === "a4" ? "a4" : "bobina",
  );
  const [vias, setVias] = useState<ViasRecibo>(() => viasDoRecibo(dados, loja.recibo?.vias));
  const [papel, setPapel] = useState<HTMLElement | null>(null);
  const dialogoRef = useRef<HTMLDivElement>(null);
  const imprimirRef = useRef<HTMLButtonElement>(null);
  const textoImprimir = vias === "duas" ? "Imprimir 2 vias" : vias === "cliente" ? "Imprimir cliente" : "Imprimir cozinha";
  useEffect(() => {
    const anterior = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setPapel(document.body);
    imprimirRef.current?.focus();
    const manterFoco = (e: FocusEvent) => {
      if (e.target instanceof Node && !dialogoRef.current?.contains(e.target)) {
        imprimirRef.current?.focus();
      }
    };
    document.addEventListener("focusin", manterFoco);
    return () => {
      document.removeEventListener("focusin", manterFoco);
      document.body.style.overflow = overflow;
      if (anterior instanceof HTMLElement && anterior.isConnected) anterior.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onFechar();
      }
      if (e.key === "Tab") {
        const botoes = dialogoRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
        const primeiro = botoes?.[0];
        const ultimo = botoes?.[botoes.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) {
          e.preventDefault(); ultimo?.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault(); primeiro?.focus();
        }
      }
      if (e.key === "Enter" && e.target === imprimirRef.current) {
        // O botão já dispara click com Enter; chamar print aqui imprimia duas vezes.
        e.stopImmediatePropagation();
        if (e.repeat) e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onFechar]);

  useEffect(() => {
    document.body.dataset["recibo"] = formato;
    document.body.dataset["vias"] = vias;
    document.body.dataset["bobina"] = loja.recibo?.largura === "58mm" ? "58mm" : "80mm";
    return () => {
      delete document.body.dataset["recibo"];
      delete document.body.dataset["vias"];
      delete document.body.dataset["bobina"];
    };
  }, [formato, vias, loja.recibo?.largura]);

  return (
    <><style>{`@media print { @page { size: ${formato === "a4" ? "A4" : `${loja.recibo?.largura === "58mm" ? "58mm" : "80mm"} auto`}; margin: ${formato === "a4" ? "10mm" : "0"}; } }`}</style><div
      ref={dialogoRef}
      role="dialog"
      aria-modal="true"
      aria-label="Recibo"
      className="overlay-in fixed inset-0 z-50 grid place-items-center bg-foreground/45 p-4"
      onClick={onFechar}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-in flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-primary/30 bg-card shadow-2xl"
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="eyebrow text-muted-foreground">{dados.tipo === "comanda" ? "Comanda a pagar" : dados.tipo === "fiado" ? "Prévia de fiado" : dados.tipo === "quitacao" ? "Recibo de quitação" : "Recibo"}</p>
            <h2 className="font-display text-2xl leading-tight tracking-wide">
              nº {numeroRecibo(dados.id)}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {(["bobina", "a4"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFormato(f)}
                className={cn(
                  "press h-11 rounded-xl border-2 px-4 text-xs font-black uppercase tracking-wide",
                  formato === f
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary/40 text-muted-foreground",
                )}
              >
                {f === "bobina" ? "Bobina" : "A4"}
              </button>
            ))}
            <button
              onClick={onFechar}
              aria-label="Fechar recibo"
              className="press grid size-11 place-items-center rounded-xl bg-secondary text-muted-foreground hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div className="shrink-0 border-b border-border p-3">
          <div role="group" aria-label="Vias para imprimir" className="grid grid-cols-3 gap-2">
            {([['duas', '2 vias'], ['cliente', 'Só cliente'], ['cozinha', 'Só cozinha']] as const).map(([valor, texto]) => <button type="button" key={valor} aria-pressed={vias === valor} onClick={() => setVias(valor)} className={cn("press min-h-11 rounded-xl border-2 px-2 text-sm font-bold", vias === valor ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-foreground")}>{texto}</button>)}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{vias === "duas" ? "1º Cliente com valores · 2º Cozinha sem preços" : vias === "cozinha" ? "Somente instruções de montagem. Não altera o Preparo." : "Comprovante completo para o cliente."}</p>
          {dados.tipo === "quitacao" && vias !== "cliente" ? <p className="mt-2 text-xs font-bold text-warning">Pedido já lançado. Imprima cozinha apenas se precisar reimprimir.</p> : null}
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-secondary/50 p-3 sm:p-5">
          <div className="recibo-previa space-y-4">
            <Vias dados={dados} loja={loja} formato={formato} vias={vias} />
          </div>
        </div>

        <div className="shrink-0 border-t border-border bg-secondary/40 p-4">
          <button
            ref={imprimirRef}
            onClick={() => window.print()}
            className="press glow-primary flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-primary font-display text-2xl tracking-wider text-primary-foreground"
          >
            <Printer className="size-7" />
            {textoImprimir}
            <span className="kbd">Enter</span>
          </button>
          <p className="mt-2 text-center text-xs text-muted-foreground">Selecione o papel no diálogo da impressora. O corte entre vias depende da configuração do equipamento.</p>
        </div>
      </div>
    </div>{papel ? createPortal(<div className="recibo-impressao" aria-hidden="true"><Vias dados={dados} loja={loja} formato={formato} vias={vias} /></div>, papel) : null}</>
  );
}
