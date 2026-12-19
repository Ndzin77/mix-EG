# EG Mix / Gestor Pro — auditoria e continuidade

Atualização: 17/12/2026. Base inicial: commit `67f97b3`. Leia este documento junto de `AGENTS.md` e `roadmap.md`; confira o código antes de tratar um documento antigo como estado atual.

## Identidade atual

O código atual é um sistema de PDV, comandas, fiados, preparo, caixa, saídas, relatórios, administração e assinatura. Não é mais o ATLAS de treino do histórico. O commit inicial desta auditoria substituiu grande parte da base anterior. Os dois Markdown enviados descrevem o EG Mix e correspondem à funcionalidade de observações presente no código, mas o hash citado no handover não é o hash atual.

## O que foi confirmado

- Rotas de vendas, fiados, preparo, caixa, saídas, relatórios, administração e assinatura existem em `src/routes/_authenticated`; há entrada, página pública, mestre e bancada por token.
- Pedido possui observação opcional nos fluxos de Cobrar e Anotar. O código repassa esse dado para as gravações, fila offline, prévia e reimpressão.
- `src/lib/recibo.ts` separa `observacaoPedido` de `observacao` financeira do fiado. Omitir observação preserva a anterior; vazio ou null remove explicitamente.
- A migração `20261217112451_baa5c5e4-9234-42b0-b8b4-1fb20706a4a8.sql` adiciona a coluna e limite de 500 caracteres. A aplicação dessa migração no banco conectado NÃO foi consultada nesta auditoria.
- Fiados usam flag própria e rota separada; os testes existentes cobrem centavos, pagamentos reais, distinção de pendências e vias de impressão.
- Rotas protegidas verificam sessão. O middleware de servidor valida token e há uso de proteção de assinatura nos serviços examinados. Isso NÃO comprova políticas e permissões atuais do banco.
- A entrada pública da Kirvano verifica token antes de tratar eventos. Implantação, eventos reais e configurações do serviço NÃO foram homologados.

## Entrega desta revisão

- Editor de impressão: caixas nativas continuam acessíveis, mas o alvo visual é um cartão inteiro com estado selecionado, marca de confirmação e foco por teclado.
- Prévia da bobina tem serrilha e sombra; decoração só em tela. A4 não recebe serrilha. Impressão não herda transformação de zoom.
- Exemplo fictício inclui observação para conferir o resultado em ambas as vias.
- Controles de zoom têm alvos de 44px; ajuste da grade evita expansão horizontal do editor no celular.
- Não foram alterados cores globais, regras financeiras, assinatura ou dados da loja.

## Verificações executadas

- `bun test`: 30 testes passaram, incluindo sete novos testes de observações.
- Registro de compilação: `build OK` após as alterações.
- Navegador em 1280×1800 e 393×852: editor real montado com dados fictícios e sem persistidor remoto. Seleção por toque e teclado, zoom, modo de movimento reduzido, A4 e chamada de impressão simulada verificados.
- Observação preenchida apareceu nas duas vias reais; campo vazio removeu o bloco nas duas.
- Estilos de impressão emulados: transformação removida e decoração de bobina ausente. Isso NÃO comprova corte, impressão física ou gravação remota.

## Próximos passos em ordem

1. Homologar atendimento com sessão real: observação em venda direta e comanda, adição de itens sem perda do texto, quitação, fila offline e reimpressão. Confirmar coluna e restrição no banco antes de diagnosticar falha de gravação.
2. Testar fisicamente bobinas de 58mm/80mm: legibilidade, margens, comprimento e corte. Sessão real e equipamento são necessários.
3. Auditar precisão dos relatórios e saldo anterior com períodos grandes. `resumoPeriodo` e `saldoGavetaAnterior` fazem leituras de coleções sem paginação explícita nos trechos examinados. Confirmar limite real e comparar totais com consulta agregada antes de afirmar truncamento ou escolher a solução.
Kirvano foi retirado das prioridades a pedido do usuário em 19/12/2026. A integração existente permanece intacta. Conferência cega e bloco de horários de maior movimento foram rejeitados e removidos das telas; não propor novamente.

## Orientação para a próxima IA

Atualize este documento e o roadmap ao concluir mudanças: registre o que realmente verificou, o que permanece simulado e o que depende da cliente. Não confunda existência de código, teste de regra, visual simulado e atendimento homologado. Preserve observação de preparo separada de fiado; não invente pagamentos para pedidos em aberto nem misture recebimento com nova produção. Mantenha a paleta atual do EG Mix: a memória histórica do verde do ATLAS não autoriza reintroduzir aquele tema neste código.
## Simplificação de 19/12/2026

O Caixa abre diretamente no movimento, sem alternância nem conferência cega. Relatórios abrem nos indicadores financeiros, sem o bloco de horários de pico. Cálculos, registros históricos e integração Kirvano não foram alterados. O item 3 acima é histórico: verificar o código atual, que já contém agregação financeira e paginação, antes de decidir nova intervenção.
