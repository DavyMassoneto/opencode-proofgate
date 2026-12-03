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
| `experimental.idle` | Sem continuação | Nunca entra em laço com dependência quebrada. |

## Surpresas de payload

| Condição | Comportamento |
| --- | --- |
| Alvo de edição não existe mais | Alvo podado na próxima checagem; sem dívida. |
| `patch` sem cabeçalhos `*** ... File:` | Nenhum alvo registrado. |
| Resultado de shell sem texto | Pergunta de verificação recebe trecho vazio; o modelo responde "não verificado" e a dívida permanece. |
| Comando com `background: true` | Não rastreado; a conclusão fica fora de banda. |
| Agente desconhecido em `ctx.agent.list` | Tratado como agente normal (não somente-leitura). |
| Sessão bifurcada ou reiniciada | Dívida é memória apenas e se perde de propósito. |

## Porta de encerramento

| Condição | Comportamento |
| --- | --- |
| Subagente, shell ou codemode em background para esta sessão | Porta retorna sem avaliar (pausa operacional). |
| O assistente faz uma pergunta material ao usuário | Parada permitida. |
| Trabalho bloqueado por segredo, login, 2FA ou autorização do usuário | Parada permitida, dívida limpa. |
| Subagente reporta `STATUS: BLOCKED` fora do escopo | Parada permitida (papéis somente-leitura precisam reportar bug a montante). |
| Continuações já em `maxGateContinuations` | Dívida limpa; o turno encerra. Evita laço infinito. |
| Juiz diz que não há trabalho não verificado | Parada permitida. |

## Falsos positivos conhecidos

- Um test runner que grava artefatos de cobertura pode ser classificado como comando mutante. Só vira dívida para agentes normais, que normalmente rodam testes mesmo.
- Um comando que verifica e apaga arquivos temporários pode ser classificado como destrutivo. Em agentes normais isso resulta em `ask`, não `deny`.
- Scripts de uma linha (`node -e "..."`) que escrevem arquivos são julgados por intenção. É a razão de a regra de escrita via shell ser probabilidade, não parser.

## Calibragem

Todos os limiares são configuráveis. Antes de baixar um, rode os casos de `src/policy/tests/policy.test.ts` com os seus comandos e confira as duas direções: negação indevida de verificação legítima e limpeza indevida por comando de inspeção.
