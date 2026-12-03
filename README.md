# opencode-proofgate

Plugin de servidor do OpenCode v2: política semântica de shell e encerramento de turno condicionado a evidência.

## O problema

Harness de agente que depende só de instrução falha em três pontos:

1. **Parada prematura.** O agente edita código, não roda o teste e encerra com um resumo "verificado / não verificado".
2. **Allowlist de fachada.** Uma lista de comandos permitidos cobre `npm test` e quebra em `pytest`, `cargo` ou no script do próprio repositório; para de proteger quando é afrouxada.
3. **Mutação pelo shell.** `Set-Content`, `Out-File`, `sed -i` e redirecionamentos escrevem arquivos sem passar por `edit`/`write`, fora da revisão de diff e dos guardas de leitura.

## Como funciona

Um juiz, três portas. Cada porta envia perguntas atômicas a um modelo de decisão e transforma probabilidades em ação no código:

| Hook | Decide | Efeito |
| --- | --- | --- |
| `ctx.permission.hook("evaluate")` | O comando escreve conteúdo de arquivo? Muta estado para um agente somente-leitura? É destrutivo? | `deny` / `ask` / `allow` |
| `ctx.tool.hook("execute.after")` | A edição mudou código executável? O comando exercitou e passou os alvos pendentes? | Abre ou limpa uma dívida de verificação por sessão |
| `ctx.session.hook("context")` | Existe dívida aberta agora? | Injeta um lembrete transitório em `system` (não persistido) |
| `ctx.session.hook("experimental.idle")` | O agente está parando com trabalho verificável pendente? | Injeta uma continuação sintética, limitada por turno |

O julgamento não é casamento de palavra-chave: o modelo lê o comando ou a edição e responde predicados atômicos; o código aplica os limiares. Por isso `git status`, `ls` e `git diff` nunca contam como verificação, teste falhando não limpa a dívida e editar `README.md` não abre nada.

## Requisitos

- OpenCode v2 com `ctx.experimental.generate.decisions`.
- Node.js no LTS mais recente (`>=26.14.0`).
- Modelo de decisão. O padrão é `typesafe/jev-latest` pela integração nativa TypeSafe AI:
  - `/connect` → **TypeSafe** com uma API key, ou
  - `TYPESAFE_API_KEY` no ambiente do servidor, ou
  - `/connect` → **OpenCode** e `opencode/jev-1.14`.

Cada chamada envia um punhado de perguntas sim/não; o custo por sessão é uma fração de centavo. Uma decisão leva poucas centenas de milissegundos em um comando não cacheado (medido em máquina local Windows); veredictos de shell ficam em cache.

## Instalação

```jsonc
{
  "plugins": [
    {
      "package": "opencode-proofgate",
      "options": {}
    }
  ]
}
```

Para um checkout local, copie ou aponte o diretório:

```jsonc
{
  "plugins": [{ "package": "D:/Projects/opencode-proofgate", "options": {} }]
}
```

## Configuração

Toda opção é opcional. Valor inválido volta ao padrão em vez de falhar o carregamento.

| Opção | Padrão | Significado |
| --- | --- | --- |
| `model` | `typesafe/jev-latest` | Referência do modelo de decisão. |
| `language` | `pt-BR` | Idioma dos avisos (`pt-BR`, `en`). As perguntas ficam em inglês. |
| `readOnlyAgents` | `plan`, `reviewer`, `verifier`, `debugger`, `explore`, `spec-mapper` | Agentes que podem rodar testes/builds mas não mutar arquivos, pacotes ou git. |
| `thresholds` | ver `examples/opencode.jsonc` | Corte de probabilidade por julgamento. |
| `maxGateContinuations` | `2` | Máximo de continuações sintéticas por turno. `0` desliga a porta de encerramento. |
| `decisionTimeoutMs` | `6000` | Timeout por decisão. |
| `shellCacheSize` | `256` | Veredictos de shell em cache. |

Os limiares foram calibrados em um conjunto pequeno de comandos representativos, não no seu repositório. Re-meça com os seus casos antes de apertar; a documentação de confiança da TypeSafe explica por que.

## Comportamento em falha

Matriz completa em [docs/FAILURE-MODES.md](docs/FAILURE-MODES.md). Resumo:

- Agente somente-leitura com juiz indisponível → shell **negado** (fecha).
- Agente normal com juiz indisponível → permissões inalteradas (abre).
- Juiz indisponível durante rastreamento → dívida existente mantida, nada novo registrado.
- Juiz indisponível no fim do turno → nenhuma continuação injetada.
- Subagente/shell/codemode em background rodando → a porta de encerramento fica quieta (pausa operacional).
- Limite de continuações atingido → dívida limpa e o turno encerra.

## O que o plugin não é

- **Não é sandbox.** É um guardrail probabilístico sobre as `permissions` determinísticas do OpenCode. Mantenha `permissions` como fronteira de segurança.
- Não revisa qualidade de código, não roda a suíte inteira por você e não decide arquitetura.
- Não persiste estado entre restarts e não enxerga mutações feitas dentro de um script de shell que ele não consegue ler.
- Não roda no OpenCode v1.

## Desenvolvimento

```bash
npm run test       # Vitest, sem rede
npm run lint       # Biome com as regras do projeto
npm run typecheck  # tsc --noEmit
npm run validate   # lint + typecheck + test
```

Os testes não chamam a rede: exercitam funções reais de configuração, classificação, política e estado. O aceite roda o pacote instalado em um servidor privado.

## Licença

MIT. Sem afiliação com TypeSafe AI, OpenCode ou Anomaly.
