import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/updateProfile"
import { createMocks, b64, gqlResponse } from "../helpers"

vi.mock("axios")

const query = (overrides = {}) => {
  const values = {
    p: "10",
    f: 'Maria "Mari"',
    l: "Silva\\Souza",
    e: "true",
    w: "null",
    g: "null",
    t: "null",
    li: "null",
    ...overrides,
  }
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, b64(v)]))
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/updateProfile", () => {
  it("manda o perfil inteiro como input em variables", async () => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors: [] } }))
    const { req, res } = createMocks({ query: query(), cookies: { token: "tok" } })

    await handler(req, res)

    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.query).toContain("$input: CreateUpdateAccountInput!")
    expect(call.data.query).not.toContain("Mari")
    expect(call.data.variables).toEqual({
      input: {
        id: "10",
        firstName: 'Maria "Mari"',
        lastName: "Silva\\Souza",
        isEmailVisible: true,
        website: "",
        github: "",
        twitter: "",
        linkedin: "",
      },
    })
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ errors: [] })
  })

  it.each([
    ["false", false],
    ["null", false],
    ["qualquer", false],
  ])("isEmailVisible %s vira %s", async (value, expected) => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors: [] } }))
    const { req, res } = createMocks({ query: query({ e: value }) })

    await handler(req, res)

    expect(axios.mock.calls[0][0].data.variables.input.isEmailVisible).toBe(expected)
  })

  it("devolve os erros de validação da mutation", async () => {
    const errors = [{ field: "website", messages: ["inválido"] }]
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors } }))
    const { req, res } = createMocks({ query: query({ w: "nope" }) })

    await handler(req, res)

    expect(res.body).toEqual({ errors })
  })
})
