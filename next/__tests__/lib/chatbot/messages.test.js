import {
  chatbotError,
  isAuthFailure,
  normalizeMessagesApiPayload,
  normalizeStructuredResponse,
  sameThreadId,
  sortMessagesChronologically,
  splitNdjsonBuffer,
  summarizeErrorPayload,
  typewriterCharsPerFrame,
} from "../../../lib/chatbot/messages"

describe("isAuthFailure", () => {
  it.each([
    [401, true],
    [403, true],
    [500, false],
    [{ response: { status: 401 } }, true],
    [{ response: { status: 404 } }, false],
    [new Error("network"), false],
    [undefined, false],
  ])("%o → %s", (input, expected) => {
    expect(isAuthFailure(input)).toBe(expected)
  })
})

describe("sortMessagesChronologically", () => {
  it("ordena por data, deixa sem data no fim e desempata pelo id numérico", () => {
    const list = [
      { id: "10", created_at: null },
      { id: "b", created_at: "2026-01-02T00:00:00Z" },
      { id: "2", created_at: undefined },
      { id: "a", created_at: "2026-01-01T00:00:00Z" },
      { id: "x", created_at: "data inválida" },
    ]

    expect(sortMessagesChronologically(list).map((m) => m.id)).toEqual(["a", "b", "2", "10", "x"])
  })

  it("não altera a lista original", () => {
    const list = [{ id: "2", created_at: "2026-01-02" }, { id: "1", created_at: "2026-01-01" }]

    sortMessagesChronologically(list)

    expect(list.map((m) => m.id)).toEqual(["2", "1"])
  })
})

describe("normalizeMessagesApiPayload", () => {
  it.each([
    [null, []],
    [[{ id: 1 }], [{ id: 1 }]],
    [{ messages: [{ id: 2 }] }, [{ id: 2 }]],
    [{ messages: "x" }, []],
    ["texto", []],
  ])("%o → %o", (input, expected) => {
    expect(normalizeMessagesApiPayload(input)).toEqual(expected)
  })
})

describe("normalizeStructuredResponse", () => {
  it("copia follow_up_questions para follow_up_prompts", () => {
    expect(normalizeStructuredResponse({ follow_up_questions: ["a"] })).toEqual({
      follow_up_questions: ["a"],
      follow_up_prompts: ["a"],
    })
  })

  it("mantém follow_up_prompts quando já existe", () => {
    const value = { follow_up_prompts: ["p"], follow_up_questions: ["q"] }
    expect(normalizeStructuredResponse(value)).toBe(value)
  })

  it.each([null, "texto", { answer: "x" }])("devolve %o sem mudar", (value) => {
    expect(normalizeStructuredResponse(value)).toBe(value)
  })
})

describe("summarizeErrorPayload", () => {
  it.each([
    [null, ""],
    ["", ""],
    ["   ", ""],
    ["  erro  ", "erro"],
    [{ detail: "x" }, '{"detail":"x"}'],
  ])("%o → %o", (input, expected) => {
    expect(summarizeErrorPayload(input)).toBe(expected)
  })

  it("corta no tamanho máximo", () => {
    expect(summarizeErrorPayload("abcdef", 3)).toBe("abc…")
  })

  it("usa String() quando o objeto não serializa", () => {
    const circular = {}
    circular.self = circular
    expect(summarizeErrorPayload(circular)).toBe("[object Object]")
  })
})

describe("chatbotError", () => {
  it("prefixa a mensagem", () => {
    expect(chatbotError("falhou").message).toBe("[Chatbot] falhou")
  })
})

describe("sameThreadId", () => {
  it.each([
    [1, "1", true],
    ["a", "a", true],
    ["a", "b", false],
    [null, null, false],
    [undefined, "1", false],
  ])("%o e %o → %s", (a, b, expected) => {
    expect(sameThreadId(a, b)).toBe(expected)
  })
})

describe("splitNdjsonBuffer", () => {
  it("guarda a linha incompleta enquanto o stream não acabou", () => {
    expect(splitNdjsonBuffer('{"a":1}\n\n{"b":2}\n{"c"', false)).toEqual({
      lines: ['{"a":1}', '{"b":2}'],
      rest: '{"c"',
    })
  })

  it("entrega tudo quando o stream acaba", () => {
    expect(splitNdjsonBuffer('{"a":1}\n{"b":2}', true)).toEqual({
      lines: ['{"a":1}', '{"b":2}'],
      rest: "",
    })
  })
})

describe("typewriterCharsPerFrame", () => {
  it.each([
    [1, 3],
    [54, 3],
    [55, 4],
    [180, 10],
  ])("%i restantes → %i por quadro", (remaining, expected) => {
    expect(typewriterCharsPerFrame(remaining)).toBe(expected)
  })
})
