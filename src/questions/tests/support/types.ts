import { type ShellDecision, type ShellPolicyInput } from "#proofgate/policy"

export type ShellResolver = (input: ShellPolicyInput) => ShellDecision

export interface SutFixture {
  sut: ShellResolver
  input: ShellPolicyInput
}
