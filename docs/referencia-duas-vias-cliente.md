Sim, entendi com 100% de clareza o que a sua cliente precisa e a dor operacional que ela quer resolver no balcão.

Ela precisa de um fluxo contínuo onde, seja ao cobrar (venda finalizada) ou ao apenas anotar (comanda aberta no salão/balcão):
1. O pedido continue entrando automaticamente na tela digital de Preparo (`/preparo`);
2. A impressora térmica cuspa 2 vias sequenciais e com propósitos visuais totalmente diferentes:
   - 1ª Via — Comprovante do Cliente: completa, com nome da loja, número do pedido, nome do cliente, itens com valores unitários, total, forma de pagamento (ou aviso de comanda a pagar) e agradecimento.
   - 2ª Via — Comanda da Cozinha / Produção: enxuta, sem preços e sem poluição visual, pensada para quem está montando o sorvete/bolo.

---

Como estruturar isso com Neurociência & Ergonomia Operacional

1. A 2ª Via da Cozinha (Foco em Atenção Seletiva e Erro Zero)
Em um balcão movimentado, o ajudante da cozinha está sob pressão, com calor e pressa. Se ele tiver que caçar o nome do cliente ou o sabor no meio de preços, CNPJ e endereço, ocorrem trocas de pedidos.
* Nome do Cliente e Nº do Pedido em tamanho GIGANTE no topo: identificação imediata a 1 metro de distância.
 Contraste e Hierarquia Estrita: os produtos vêm em negrito com a quantidade bem visível, e os sabores, adicionais e complementos vêm destacados e indentados logo abaixo (ex: 2x Taça Especial / Sabores: Ninho com Nutella / Adicionais: Morango fresco*).
* Zero ruído cognitivo: removemos preços, subtotal, formas de pagamento, troco e dados da loja. Isso economiza bobina e foca 100% no que precisa ser preparado.
* Caixa de conferência (Checkbox `[ ]`): um quadradinho ao lado de cada item para o montador ticar antes de entregar.

2. A 1ª Via do Cliente (Foco em Confiança e Transparência)
* Mantém o design acolhedor já configurado no Admin da loja (logo, dados da loja, itens detalhados com preços).
* Se a venda foi paga, sai com o status de quitação e forma de pagamento.
* Se foi apenas "Anotada" (comanda), sai identificada como "COMPROVANTE DE COMANDA — CONSUMO NO SALÃO" (ou prévia de fiado, se for o caso).

3. Impressão Contínua na Impressora Térmica (Corte Automático)
* Tecnicamente, usamos a quebra de página de impressão térmica (`break-after: page;`).
* Com um único clique no botão ou toque no Enter, a impressora imprime a Via do Cliente, avança/corta a bobina e, logo em seguida, imprime a Via da Cozinha sem precisar mandar imprimir duas vezes.

4. Controle Rápido no Modal do PDV (Lei de Hick — Decisão em 1 segundo)
* Ao finalizar a venda ou clicar em "Anotar conta", abre o modal com a prévia das duas vias.
* Botão principal em Verde Esmeralda: "Imprimir 2 Vias (Cliente + Cozinha) [Enter]".
* Alternadores rápidos de topo para dias atípicos:
  - `[2 Vias (Cliente + Cozinha)]` (Padrão)
  - `[Apenas Cliente]`
  - `[Apenas Cozinha]`
* Uma chave nas configurações do Admin para a loja escolher se deseja as duas vias sempre ativas por padrão.

---

Próximos passos

Podemos implementar esse fluxo com o visual otimizado das duas vias e o suporte tanto para a venda cobrada quanto para a comanda anotada.

Quando quiser que eu construa essa funcionalidade no código, me avise que posso alternar para o modo de construção para implementar e validar na tela de vendas.