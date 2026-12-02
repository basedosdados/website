import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/updateProfileSurvey"
import { createMocks, b64, gqlResponse } from "../helpers"

vi.mock("axios")

const answers = { p: "10", f: "ACADEMIA", l: 'CARGO "X"', i: "SMALL", t: "PYTHON", g: "GOAL", d: "SEARCH", e: "YES" }
const query = (extra = {}) => ({
  ...Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, b64(v)])),
  ...extra,
})

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/updateProfileSurvey", () => {
  it("manda as respostas como input em variables", async () => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors: [] } }))
    const { req, res } = createMocks({ query: query({ s: "false" }), cookies: { token: "tok" } })

    await handler(req, res)

    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.query).toContain("$input: CreateUpdateAccountInput!")
    expect(call.data.query).not.toContain("CARGO")
    expect(call.data.variables).toEqual({
      input: {
        id: "10",
        workArea: "ACADEMIA",
        workRole: 'CARGO "X"',
        workSize: "SMALL",
        workDataTool: "PYTHON",
        workGoal: "GOAL",
        discoveryMethod: "SEARCH",
        availableForResearch: "YES",
      },
    })
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ errors: [] })
  })

  it("com s=true pula a pesquisa e manda os valores padrão", async () => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors: [] } }))
    const { req, res } = createMocks({ query: query({ s: "true" }) })

    await handler(req, res)

    expect(axios.mock.calls[0][0].data.variables).toEqual({
      input: {
        id: "10",
        availableForResearch: "NO",
        workArea: null,
        workRole: null,
        workSize: null,
        workDataTool: "NONE",
        workGoal: null,
        discoveryMethod: null,
      },
    })
    expect(res.statusCode).toBe(200)
  })

  it("500 com os erros de validação", async () => {
    const errors = [{ field: "workArea", messages: ["inválido"] }]
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors } }))
    const { req, res } = createMocks({ query: query() })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ errors })
  })

  it("500 em vez de lançar quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: query() })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ errors: "err" })
  })

  it("500 quando a resposta não traz a mutation", async () => {
    axios.mockResolvedValue({ data: { errors: [{ message: "boom" }] } })
    const { req, res } = createMocks({ query: query() })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ errors: "err" })
  })
})
