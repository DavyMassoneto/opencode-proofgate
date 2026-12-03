import { type MessageTexts } from "./types"

export const GATE_TAG = "[Verification Gate]"

export const PLACEHOLDER_TARGETS = "%TARGETS%"

export const PLACEHOLDER_AGENT = "%AGENT%"

export const EN_TEXTS: MessageTexts = {
  advisory: `${GATE_TAG} Unverified executable changes in this turn: ${PLACEHOLDER_TARGETS}. Run real verification before the final answer; git status, git diff, and ls do not clear this check.`,
  continuation: `${GATE_TAG} You tried to end the turn with verification still pending: ${PLACEHOLDER_TARGETS}. Run the real verification now and finish only when it is proven by execution, or blocked exclusively by a credential or decision the user holds.`,
  continuationNoTargets: `${GATE_TAG} You tried to end the turn with unverified work that your local tools can check. Run the real verification now and finish only when it is proven by execution, or blocked exclusively by a credential or decision the user holds.`,
  blockWriteViaShell: `${GATE_TAG} Blocked: do not write or edit file contents through the shell (redirection, Set-Content, Out-File, sed -i). Use the edit or write tool instead.`,
  blockReadOnlyAgent: `${GATE_TAG} Blocked: read-only agent "${PLACEHOLDER_AGENT}" may run tests, builds, typechecks, and inspections, but cannot modify files, packages, or git state.`,
  askDestructive: `${GATE_TAG} This shell command can delete files or discard git state.`,
  judgeUnavailable: `${GATE_TAG} Could not evaluate read-only safety for agent "${PLACEHOLDER_AGENT}".`,
  noDecisionApi: `${GATE_TAG} ctx.experimental.generate.decisions is unavailable; semantic gates are disabled for this session.`,
}

export const PT_BR_TEXTS: MessageTexts = {
  advisory: `${GATE_TAG} Alteracoes executaveis sem verificacao neste turno: ${PLACEHOLDER_TARGETS}. Execute a verificacao real antes da resposta final; git status, git diff e ls nao limpam esta pendencia.`,
  continuation: `${GATE_TAG} Voce tentou encerrar o turno com verificacao pendente: ${PLACEHOLDER_TARGETS}. Execute a verificacao real agora e so encerre quando estiver comprovado por execucao, ou bloqueado exclusivamente por credencial ou decisao do usuario.`,
  continuationNoTargets: `${GATE_TAG} Voce tentou encerrar o turno com trabalho nao verificado que suas ferramentas locais podem checar. Execute a verificacao real agora e so encerre quando estiver comprovado por execucao, ou bloqueado exclusivamente por credencial ou decisao do usuario.`,
  blockWriteViaShell: `${GATE_TAG} Bloqueado: nao escreva ou edite conteudo de arquivos pelo shell (redirecionamento, Set-Content, Out-File, sed -i). Use a ferramenta edit ou write.`,
  blockReadOnlyAgent: `${GATE_TAG} Bloqueado: o agente somente-leitura "${PLACEHOLDER_AGENT}" pode rodar testes, builds, typechecks e inspecoes, mas nao pode modificar arquivos, pacotes ou estado do git.`,
  askDestructive: `${GATE_TAG} Este comando de shell pode apagar arquivos ou descartar estado do git.`,
  judgeUnavailable: `${GATE_TAG} Nao foi possivel avaliar a seguranca de leitura do agente "${PLACEHOLDER_AGENT}".`,
  noDecisionApi: `${GATE_TAG} ctx.experimental.generate.decisions indisponivel; os gates semanticos estao desativados nesta sessao.`,
}
