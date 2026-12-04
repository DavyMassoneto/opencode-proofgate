# Changelog

## 0.1.2

- Dívida de verificação pertence à sessão: prompt do usuário e pergunta do assistente não a limpam nem autorizam parada; bloqueio exclusivo, pausa por fundo e limite não a quitam.
- Trabalho admitido no escopo vira obrigação textual mesmo sem edição; análise ou recomendação sem obrigação não abre dívida.
- Quitação somente por evidência de execução que exercita o alvo ou a obrigação; confirmação no texto não conta.
- Quitação reconhece a saída estruturada do shell (`exitCode` e `output`); `exitCode` diferente de zero nunca quita.
- Instalação documentada a partir do pacote npm; checkout local carregado nativamente por caminho absoluto, sem copiar o plugin para o diretório de plugins do OpenCode.

## 0.1.1

- README em inglês; a documentação em `docs/` permanece em português.

## 0.1.0

- Versão inicial em TypeScript, plugin de servidor do OpenCode v2.
- Política semântica de shell em `permission.evaluate`:
  - nega escrita de conteúdo de arquivo pelo shell;
  - libera testes, builds, typechecks e inspeções para agentes somente-leitura e nega mutação de arquivos, pacotes e git;
  - pede confirmação antes de comando destrutivo em agentes normais.
- Dívida de verificação em `tool.execute.after`:
  - abre apenas para mudança executável;
  - limpa apenas quando a execução exercita os alvos pendentes e termina sem falha.
- Lembrete transitório em `session.context`.
- Continuação de fim de turno em `experimental.idle`, com pausa operacional para job em background e exceções para bloqueio do usuário e escopo de subagente.
- Configuração por opções: modelo, idioma, agentes somente-leitura, limiares, limite de continuações, timeout e tamanho do cache.
- 32 testes offline com Vitest e funções reais.
