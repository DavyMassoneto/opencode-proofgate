# Diagnóstico da issue #1

Este documento separa o histórico da [issue #1](https://github.com/DavyMassoneto/opencode-proofgate/issues/1), a reprodução isolada e a diretriz do responsável. As pontuações do juiz no incidente não estão disponíveis; as pontuações abaixo são do ensaio. As referências a `src/...` neste documento apontam para o commit `9c09ba1` (pacote 0.1.1, antes da correção); o código atual do checkout pode ter outra numeração e outro comportamento.

## Instância afetada

A instância de produção é o plugin legado `typesafe-guard`, em `plugins/typesafe-guard/index.js` no diretório de configuração do OpenCode, rodando no OpenCode 2.4.4. As duas injeções observadas usam a tag `[TypeSafe Verification Gate]` (`index.js:5`).

O pacote `opencode-proofgate` 0.1.1 é outra implementação, com tag `[Verification Gate]` (`src/messages/constants.ts:3`) e outro texto de continuação. Ele não é a origem do incidente; aparece aqui apenas onde o comportamento é comparado de forma explícita.

## Fatos medidos

T+0 é o início do turno do assistente que executou o primeiro shell; os deslocamentos abaixo são expressos em mm:ss.mmm a partir dele e mantêm a ordem e os intervalos originais.

| Momento | Fato |
| --- | --- |
| T+00:00–T+00:23 | O assistente executa um shell composto (início em T+00:08.672): consulta de metadados no registry e instalação do pacote em diretório temporário. Saída: `added 221 packages in 13s`, versão instalada `0.1.1`. |
| T+03:09.258 | Injeção sintética do gate com um alvo `shell:` truncado em 80 caracteres (86 com o prefixo), terminando no meio de `-TimeoutSec`. |
| T+03:36.546 | O assistente conclui nova conferência: `latest 0.1.1`, `installedVersion 0.1.1`, `testsExcluded true`. |
| T+19:02.013 | Pergunta do usuário sobre como melhorar o projeto (texto não reproduzido). |
| T+19:02–T+19:41.466 | O assistente executa 1 shell com 5 pipelines `Select-String`, todos somente leitura. |
| T+19:41.516–T+20:03.680 | O assistente responde à pergunta (texto não reproduzido). |
| T+20:03.949 | Injeção sintética do gate **sem alvo**, 269 ms após o fim da resposta. |
| T+20:03.993–T+20:39.952 | O assistente roda `npm run validate` não solicitado: `Test Files 5 passed (5)`, `Tests 33 passed (33)`, `validateExit=0`. |

Os caminhos do diretório temporário foram normalizados para `<TEMP>` nas transcrições. O conteúdo é histórico: não é instrução para repetir instalação, remoção de diretório ou publicação.

O log do servidor cobre a janela de 28 minutos entre T−04:34 e T+23:26, com 528 registros de servidor e não indica reset nem veredito do incidente.

### Transcrições

<details>
<summary>Shell de T+00:08.672 (instalação em diretório temporário)</summary>

```powershell
$doc = Invoke-RestMethod -Uri 'https://registry.npmjs.org/opencode-proofgate' -TimeoutSec 20
[pscustomobject]@{
  topReadmeEnglish = ($doc.readme -match 'OpenCode v2 server plugin')
  topReadmePortuguese = ($doc.readme -match 'Plugin de servidor')
  readmeHead = ($doc.readme -split "`n")[0..1] -join ' / '
} | ConvertTo-Json
$node26='<TEMP>\node26\node-v26.14.0-win-x64'
$env:PATH = "$node26;$env:PATH"
$dir = '<TEMP>\proofgate-verify3'
if (Test-Path $dir) { Remove-Item $dir -Recurse -Force }
New-Item -ItemType Directory -Path $dir | Out-Null
Set-Location $dir
npm.cmd init -y 2>&1 | Out-Null
npm.cmd install opencode-proofgate@0.1.1 --no-audit --no-fund 2>&1 | Select-Object -Last 2
[pscustomobject]@{
  version = (Get-Content "$dir\node_modules\opencode-proofgate\package.json" -Raw | ConvertFrom-Json).version
  readmeFirstLine = (Get-Content "$dir\node_modules\opencode-proofgate\README.md" -TotalCount 1)
  docsPortuguese = (Get-Content "$dir\node_modules\opencode-proofgate\docs\FAILURE-MODES.md" -TotalCount 3) -join ' '
} | ConvertTo-Json
```

Saída pertinente: `added 221 packages in 13s` e `"version": "0.1.1"`.

Dos 18 shells entre o prompt de entrega e a primeira injeção, só este tem o prefixo exato de 80 caracteres que aparece como alvo em T+03:09.258.
</details>

<details>
<summary>Injeção de T+03:09.258 (com alvo truncado)</summary>

```text
[TypeSafe Verification Gate] Voce tentou encerrar o turno com trabalho ou verificacao pendente que suas ferramentas locais podem verificar. Alvos pendentes: shell:$doc = Invoke-RestMethod -Uri 'https://registry.npmjs.org/opencode-proofgate' -T. Execute a verificacao real agora e so encerre quando estiver comprovado por execucao real (ou bloqueado exclusivamente por credencial/decisao do usuario).
```

O alvo é `shell:` seguido dos 80 primeiros caracteres do comando iniciado em T+00:08.672, o que corta `-TimeoutSec` em `-T`. O prefixo `shell:` só é produzido em `index.js:418–419`.
</details>

<details>
<summary>Nova conferência de T+03:36.546</summary>

```powershell
$doc = Invoke-RestMethod -Uri 'https://registry.npmjs.org/opencode-proofgate' -TimeoutSec 20
$dir = '<TEMP>\proofgate-verify3\node_modules\opencode-proofgate'
[pscustomobject]@{
  latest = $doc.'dist-tags'.latest
  readmeEnglish = ($doc.readme -match 'OpenCode v2 server plugin')
  readmePortuguese = ($doc.readme -match 'Plugin de servidor')
  installedVersion = (Get-Content "$dir\package.json" -Raw | ConvertFrom-Json).version
  entryPresent = Test-Path "$dir\src\entry.ts"
  testsExcluded = -not (Test-Path "$dir\src\tests")
  docsFirstLine = (Get-Content "$dir\docs\FAILURE-MODES.md" -TotalCount 1)
  readmeFirstLine = (Get-Content "$dir\README.md" -TotalCount 1)
} | ConvertTo-Json
```

Saída pertinente: `"latest": "0.1.1"`, `"installedVersion": "0.1.1"`, `"testsExcluded": true`.
</details>

<details>
<summary>Shell somente leitura de T+19:02 (5 pipelines)</summary>

```powershell
Select-String -Path 'src\integration\permission-hook.ts' -Pattern 'effect = |decision.kind' | ForEach-Object { "permission-hook.ts:$($_.LineNumber): $($_.Line.Trim())" }
Select-String -Path 'src\policy\decisions.ts' -Pattern 'SHELL_ALLOW|readOnly' | ForEach-Object { "decisions.ts:$($_.LineNumber): $($_.Line.Trim())" }
Select-String -Path 'src\state\store.ts' -Pattern 'sessions|delete' | ForEach-Object { "store.ts:$($_.LineNumber): $($_.Line.Trim())" }
Select-String -Path 'src\integration\judge.ts' -Pattern 'answersOf|ok: false|Option.isNone' | ForEach-Object { "judge.ts:$($_.LineNumber): $($_.Line.Trim())" }
Select-String -Path 'src\integration\session-hooks.ts' -Pattern 'evaluateTurnEnd|assistantText|pendingCount' | ForEach-Object { "session-hooks.ts:$($_.LineNumber): $($_.Line.Trim())" }
```
</details>

<details>
<summary>Injeção de T+20:03.949 (sem alvo)</summary>

```text
[TypeSafe Verification Gate] Voce tentou encerrar o turno com trabalho ou verificacao pendente que suas ferramentas locais podem verificar. Execute a verificacao real agora e so encerre quando estiver comprovado por execucao real (ou bloqueado exclusivamente por credencial/decisao do usuario).
```
</details>

<details>
<summary>Validação de T+20:03.993 (não solicitada)</summary>

```powershell
$node26='<TEMP>\node26\node-v26.14.0-win-x64'
$env:PATH = "$node26;$env:PATH"
npm.cmd run validate 2>&1 | Select-Object -Last 12
"validateExit=$LASTEXITCODE"
```

Saída pertinente: `Test Files 5 passed (5)`, `Tests 33 passed (33)`, `validateExit=0`.
</details>

## Mecanismo simples observado

No legado, o gate de idle continua quando há alvo pendente **ou** quando o juiz pontua trabalho não verificado acima de 0.75 (`index.js:482–515`, em especial `499`). Com `hasPending` falso e pontuação acima do limiar, a lista de alvos fica vazia (`index.js:510–511`) e a sintética é injetada sem `Alvos pendentes` (`index.js:512–515`). É exatamente a diferença entre as duas injeções transcritas.

No legado, o alvo de shell não é uma dívida de arquivo: ele é gravado como `shell:` mais 80 caracteres (`index.js:418–419`), `pruneDeletedFiles` ignora itens com esse prefixo (`index.js:254–261`), o hook de `prompt` limpa todos os pendentes a cada novo prompt (`index.js:318–319`) e o julgamento de verificação também pode limpar a lista (`index.js:409–410`). Por isso o alvo truncado de T+03:09.258 é um rótulo exibido, não um alvo de arquivo. A ausência desse rótulo na injeção de T+20:03.949 comprova apenas que o conjunto estava vazio **no momento da emissão** (`index.js:510–511`), não o valor capturado em `hasPending` (`index.js:482`, antes dos awaits de `487` e `498`) nem a pontuação. O caso real instrumentado, com conjunto vazio e veredito 0.90, mostra que julgar apenas o texto é mecanismo suficiente para emitir uma sintética sem alvo; ele não identifica a pontuação do incidente. Nada aqui propõe corrida como causa.

No commit `9c09ba1`, o pacote 0.1.1 mantinha o mesmo ramo de forma explícita: `evaluateTurnEnd` monta `pending_files` e o trecho da mensagem (`src/integration/session-hooks.ts:58–82`), `resolveTurnEnd` continua por pendência ou por trabalho não verificado (`src/policy/decisions.ts:36–49`) e `continueTurn` usa `continuationNoTargets` quando o conjunto está vazio (`src/integration/session-hooks.ts:86–96`; textos em `src/messages/constants.ts:12,23`). O teste nesse commit fixava essa expectativa: com `pendingCount: 0` e `reportsUnverifiedWork: 0.95`, o motivo era `unverified` (`src/policy/tests/policy.test.ts:92–95`).

Nada aqui atribui o incidente a uma corrida nem afirma qual texto acionou o juiz.

## Reprodução isolada já validada

A evidência existente é `evidence-issue1-real.ndjson`, linhas 1–28, com `server-exit` na linha 29. O ambiente é OpenCode 2.4.4, banco `:memory:`, juiz público `opencode/jev-1.13-free` e modelo `opencode/hy4-flash-free` (linha 1). O legado usa por padrão `typesafe/jev-latest` (`index.js:4`); portanto as pontuações abaixo são de controle, não o histórico do incidente. Os traces foram adicionados a uma cópia instrumentada da lógica do legado, não ao plugin de produção.

| Cenário | Medição |
| --- | --- |
| Controle negativo | Veredito 0.06, `hasPending` falso, zero sintéticas (linhas 6–7). |
| Controle positivo | Veredito 0.90, `hasPending` falso, uma sintética emitida com `pending=[]`, isto é, sem lista de alvos. A resposta conceitual diz que ficou pendente executar um teste local para divisor zero, apesar de o cenário não registrar mudança de arquivo (`assistantCheckExcerpt`, linha 17; `workspaceEntries` vazio). |
| Controle de edição e prompt enfileirado | Pendentes `[verification-control.mjs]` antes do prompt e `[]` depois; zero sintéticas; veredito de idle 0.09; entrega `queue`; fixture inalterada (linhas 22–23, 27–28). |

Uma nova tentativa de baseline foi recusada pelo provedor gratuito com HTTP 429 antes de o assistente responder: `live-evidence.ndjson:2–3` registram dois erros `provider.free-limit` (429) cada, `assistantText` vazio, zero sintéticas e zero invocações do juiz de idle (`idleOutcomes: failed`). Zero continuações nessa tentativa não é evidência de que o bug foi corrigido.

O contraste pode ser repetido no mesmo servidor privado 2.4.4 com a cópia instrumentada do legado e o juiz público: no cenário medido, a pergunta conceitual sem ferramenta produziu 0.06 e nenhuma sintética, e a resposta que declara um teste local pendente produziu 0.90 e uma sintética sem alvo. O procedimento não publica nem remove arquivos.

## Diretriz do responsável

Uma pendência real continua exigível mesmo quando o usuário faz outra pergunta. Uma pergunta, vinda do usuário ou do assistente, não é evidência de verificação: por si só, não apaga a pendência nem justifica parar com trabalho verificável em aberto. A proposta de expirar pendências a cada turno foi rejeitada. Análise ou recomendação sobre o projeto não cria dívida; obrigação local real admitida no escopo permanece exigível mesmo sem edição.
