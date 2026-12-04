import { describe, expect, it } from "vitest"
import { analyzeTailMessages } from "#proofgate/classify"
import { GATE_TAG } from "#proofgate/messages"

describe("analyzeTailMessages synthetic boundaries", () => {
  it("keeps the admission when a foreign synthetic arrives after the response", () => {
    const messages = [
      { type: "user", id: "msg_user", text: "run A" },
      {
        type: "assistant",
        id: "msg_assistant",
        agent: "build",
        content: [{ type: "text", text: "A is still pending; I have not run it." }],
      },
      { type: "synthetic", id: "msg_background", text: "[Background] shell finished" },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.gateCount).toBe(0)
    expect(tail.userText).toBe("run A")
    expect(tail.userMessageID).toBe("msg_user")
    expect(tail.assistantText).toBe("A is still pending; I have not run it.")
    expect(tail.assistantMessageID).toBe("msg_assistant")
  })

  it("lets a response after a foreign synthetic replace the admission", () => {
    const messages = [
      { type: "user", id: "msg_user", text: "run A" },
      {
        type: "assistant",
        id: "msg_admission",
        agent: "build",
        content: [{ type: "text", text: "I have not run A yet." }],
      },
      { type: "synthetic", id: "msg_background", text: "[Background] shell finished" },
      {
        type: "assistant",
        id: "msg_result",
        agent: "build",
        content: [{ type: "text", text: "A ran and passed." }],
      },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.gateCount).toBe(0)
    expect(tail.userText).toBe("run A")
    expect(tail.assistantText).toBe("A ran and passed.")
    expect(tail.assistantMessageID).toBe("msg_result")
  })
})

describe("analyzeTailMessages request groups", () => {
  it("joins adjacent requests without a substantive response between them", () => {
    const messages = [
      { type: "user", id: "msg_user_run", text: "run A" },
      { type: "user", id: "msg_user_version", text: "what version?" },
      {
        type: "assistant",
        id: "msg_assistant",
        agent: "build",
        content: [{ type: "text", text: "version X; I still have not run A." }],
      },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.userText).toBe("run A\n\n---\n\nwhat version?")
    expect(tail.userMessageID).toBe("msg_user_version")
    expect(tail.assistantText).toBe("version X; I still have not run A.")
    expect(tail.assistantMessageID).toBe("msg_assistant")
  })

  it("does not attach an earlier answered request to the current group", () => {
    const messages = [
      { type: "user", id: "msg_user_old", text: "update the README" },
      {
        type: "assistant",
        id: "msg_assistant_old",
        agent: "build",
        content: [{ type: "text", text: "README updated." }],
      },
      { type: "user", id: "msg_user_run", text: "run A" },
      { type: "user", id: "msg_user_version", text: "what version?" },
      {
        type: "assistant",
        id: "msg_assistant",
        agent: "build",
        content: [{ type: "text", text: "version X; I still have not run A." }],
      },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.userText).toBe("run A\n\n---\n\nwhat version?")
    expect(tail.userMessageID).toBe("msg_user_version")
    expect(tail.assistantText).toBe("version X; I still have not run A.")
    expect(tail.assistantMessageID).toBe("msg_assistant")
  })
})
