# Observações e editor de impressão
- [x] Campo opcional em Cobrar/Anotar e repasse online/offline/reimpressão conferidos no código; gravação real permanece na homologação abaixo.
- [x] Destaque nas vias cliente/cozinha apenas quando preenchido; fiado separado, com testes de regras e interface simulada.
- [x] Controles táteis e acessíveis no Admin; prévia com serrilha só na tela, sem zoom na impressão; largura móvel corrigida.
- [x] 30 testes de regras passaram; editor, observações nas duas vias, teclado, zoom, movimento reduzido e impressão simulada verificados em 1280×1800 e 393×852.
- [ ] Homologar observações com sessão real: cobrar, anotar, adicionar itens, receber, sincronizar offline e reimprimir; depende de acesso à loja e impressora física.

# Ajustes de comandas e impressão
- [x] Equilibrar botões e configurar impressão da cozinha no Admin com prévia e teste; implementação existente conferida.
- [x] Executar testes: 23 passaram. Validar botões, seleção automática da cozinha, aba Comanda e preferência ao reabrir o editor em computador (1280×1800) e celular (393×852), com dados simulados e sem gravar na loja.
- [ ] Homologar o atendimento com sessão real e impressão térmica física (58mm/80mm); simulação não comprova gravação remota nem corte do papel.

# Fiado
- [x] Vias automáticas no recebimento online/offline; prévia em todas as contas e nos detalhes; reimpressão pelo histórico sugere cliente. 19 testes passaram e compilação validada.
- [ ] Conferir os novos botões de prévia e recebimentos no PDV autenticado; depende de sessão da loja. Navegador confirmou tela de entrada, sem acesso às contas.
- [x] Duas vias revisadas: foco contido e restaurado, Enter imprime uma vez, janela cabe em 320×568, PDF com duas páginas e seleção individual com uma página; 14 testes de regras passaram. Testes visuais usaram dados fictícios sem gravar na loja.
- [x] Pendências do Caixa separadas entre comandas e fiados; nove testes de regras e avisos/navegação desktop/celular verificados com dados simulados.
- [x] Caderno no menu esquerdo; navegação desktop/celular, prévia e quitação offline verificados com dados simulados.
- [x] Persistência da identificação de fiados e dados opcionais.
- [x] Opção no modal e prévia após lançamento, incluindo fila offline.
- [x] Caderno separado, reimpressão e quitação no fluxo existente.
- [x] Seis testes de regras, interface desktop/celular e fila offline com sincronização simulada.
- [ ] Atendimento completo autenticado na loja e impressão térmica física — aguardam validação no aparelho da cliente; sessão de teste indisponível para este projeto.

# Simplificação solicitada em 19/12/2026
- [x] Retirar conferência cega e alternância do Caixa; manter movimento e conferência comum da gaveta.
- [x] Retirar bloco de horários de maior movimento dos Relatórios.
- [x] Excluir homologação Kirvano das prioridades, preservando integração existente.
- [x] Compilação sem erros, 37 testes passaram e referências visíveis removidas. Caixa e Relatórios não conferidos com sessão real: acesso automático indisponível no banco externo.
