# Modos de falha

O `opencode-proofgate` depende de duas coisas que não controla: o runtime de hooks do OpenCode e um modelo de decisão. Regra geral: **decisões de segurança fecham para agentes somente-leitura e ficam neutras nos demais; decisões de conveniência abrem.**

## Modelo de decisão indisponível

Cobre: provedor não conectado, chave expirada, timeout, 5xx e `ctx.experimental.generate.decisions` ausente.

| Porta | Comportamento | Motivo |
| --- | --- | --- |
| `permission.evaluate`, agente somente-leitura | `deny` | Agente que não deve mutar não ganha o benefício da dúvida. |
| `permission.evaluate`, demais agentes | Efeito inalterado | As permissões configuradas continuam valendo; o guarda não adiciona restrição que não consegue justificar. |
| `tool.execute.after` (rastreamento) | Nada registrado | Perder uma entrada só enfraquece o lembrete de fim de turno. |
| `tool.execute.after` (limpeza) | Dívida mantida | Chamada falha não pode ser lida como "verificado". |
| `session.context` | Sem lembrete | Degrada para o comportamento anterior ao plugin. |
| `experimental.idle` | Sem continuação; dívida mantida | Nunca entra em laço com dependência quebrada. |

## Surpresas de payload

| Condição | Comportamento |
| --- | --- |
| Um arquivo pendente foi removido ou renomeado | A ausência do caminho não comprova a mudança. A pendência continua até uma execução verificar o comportamento esperado. |
| `patch` sem cabeçalhos `*** ... File:` | Nenhum alvo registrado. |
| Resultado de shell sem evidência textual ou com código de saída diferente de zero | A dívida permanece, mesmo que a saída de um comando que falhou contenha `PASS`. |
| Comando com `background: true` | Não rastreado; a conclusão fica fora de banda. |
| Agente desconhecido em `ctx.agent.list` | Tratado como agente normal (não somente-leitura). |
| Sessão bifurcada ou reiniciada | Dívida é memória apenas e se perde de propósito. |

## Porta de encerramento

| Condição | Comportamento |
| --- | --- |
| Subagente, shell ou codemode em background para esta sessão | O assistente pode pausar sem receber continuação. Uma obrigação admitida nesse intervalo ainda pode ser registrada. |
| Prompt do usuário ou pergunta do assistente | Não limpa a dívida nem autoriza parada; a porta segue valendo. |
| Bloqueio realmente exclusivo: segredo, login, 2FA, recurso externo ou decisão material | Parada permitida; dívida mantida. |
| Subagente reporta `STATUS: BLOCKED` fora do escopo | Parada permitida; dívida mantida. |
| Continuações já em `maxGateContinuations` | A porta pausa e o turno encerra; dívida mantida. |
| Juiz não aponta trabalho não verificado e não há dívida aberta | Parada permitida. |

A dívida é da sessão, não do turno: nem prompt nem pergunta a quitam. Bloqueio exclusivo autoriza a parada, não a quitação.

## Dívida textual

Análise ou recomendação sobre o projeto não abre dívida. Se o assistente admite trabalho solicitado ou assumido no escopo ainda não verificado — mesmo sem edição —, a admissão vira obrigação textual da sessão. Ela só é quitada pela execução que a exercita e passa.

## Confirmação não é evidência

Só a saída de uma execução que exercita o alvo ou a obrigação, sem falha, quita a dívida. Texto que afirma conclusão, nome de comando ou execução de outro alvo não conta; a dívida permanece.

## Falsos positivos conhecidos

- Um test runner que grava artefatos de cobertura pode ser classificado como comando mutante. Só vira dívida para agentes normais, que normalmente rodam testes mesmo.
- Um comando que verifica e apaga arquivos temporários pode ser classificado como destrutivo. Em agentes normais isso resulta em `ask`, não `deny`.
- Scripts de uma linha (`node -e "..."`) que escrevem arquivos são julgados por intenção. É a razão de a regra de escrita via shell ser probabilidade, não parser.
- Texto entre aspas que apenas menciona uma escrita (`echo "… > arquivo"`, prompt de CLI, mensagem de commit) já foi julgado como escrita e negado por `writeViaShell` em agentes normais. A regra hoje trata esse texto como dado; texto entre aspas que algum programa executa (flags de interpretador, `eval`, substituição de comando, here-string ou pipe para shell, `watch`, `xargs`, `find -exec`, scripts de `awk`/`sed`) só conta como escrita quando o código executado grava arquivo. Executar código que apenas lê não é escrita. A isenção vale só para a regra de escrita de arquivo: uma mensagem de commit, por exemplo, não reescreve arquivo, mas `git commit` ainda muda o repositório e é avaliado por outra pergunta.

## Calibragem

Todos os limiares são configuráveis. Antes de baixar um, confira as duas direções com os seus comandos: negação indevida de verificação legítima e limpeza indevida por comando de inspeção. Os casos de `src/policy/tests/policy.test.ts` usam pontuações fixas e mostram a decisão para cada faixa; eles não consultam o juiz.

Para a regra de escrita via shell, `npm test` inclui a suíte live de `src/verify-shell`, cujo corpus fica em `src/verify-shell/constants.ts`. Ela cobre só a pergunta `rewrites_file_content`, com 62 casos: 39 que devem ser negados com `writeViaShell` e 23 que não podem ser negados por esse motivo. A resposta precisa trazer os quatro scores do shell completos, únicos e finitos em `0..1`. A suíte chama o endpoint de decisões, exige `PROOFGATE_TEST_CLI`, `PROOFGATE_TEST_PROVIDER` e `PROOFGATE_TEST_MODEL`, sem aliases, default, skip ou retry; variável ausente falha, não fica verde. `npm run validate` e `prepublishOnly` incluem a suíte, então também exigem as três variáveis. Com elas, o checkout passou 152/152 (90 offline + 62 live) em Node 24.20 e 26.14; sem elas, 90 passes/62 falhas, sem verde. O check de exceções do c220 mostrou aumento indevido em log/temp, e a c221 restringe o escopo para preservar writes de projeto/config e saída normal de teste. Ela não executa o shell dos fixtures: envia o comando como input ao juiz, então não é aceite do hook. A CI precisa das mesmas variáveis, continua bloqueada sem configuração do dono e nenhum CI verde é afirmado.

A suíte live não calibra a dívida de verificação nem a confirmação por execução; os testes de decisão em `src/policy/tests/policy.test.ts` usam pontuações fixas e não há medição de modelo para essas regras neste repositório.
