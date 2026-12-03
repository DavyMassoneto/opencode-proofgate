import { type ShellDecisionKind, type TurnEndKind } from "./types"

export const SHELL_ALLOW: ShellDecisionKind = "allow"

export const SHELL_DENY: ShellDecisionKind = "deny"

export const SHELL_ASK: ShellDecisionKind = "ask"

export const SHELL_UNCHANGED: ShellDecisionKind = "unchanged"

export const TURN_CONTINUE: TurnEndKind = "continue"

export const TURN_STOP: TurnEndKind = "stop"

export const ABSENT_SCORE = 0
