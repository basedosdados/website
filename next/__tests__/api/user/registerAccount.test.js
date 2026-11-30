import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/registerAccount"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const query = (overrides = {}) => ({
  f: b64("Maria"),
  l: b64("D'Ávila"),
  e: b64("maria@exemplo.org"),
  p: b64('se"nh\\a'),
  ...overrides,
})

const created = (errors = []) =>
  gqlResponse({ CreateUpdateAccount: { account: { id: "1", email: "maria@exemplo.org" }, errors } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/registerAccount", () => {
  it("cria a conta mandando os dados decodificados em variables", async () => {
    axios.mockResolvedValue(created())
    const { req, res } = createMocks({ query: query({ c: b64("+5521999999999") }) })

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
    const call = axios.mock.calls[0][0]
    expect(call.headers).toBeUndefined()
    expect(call.data.query).toContain("$input: CreateUpdateAccountInput!")
    expect(call.data.variables).toEqual({
      input: {
        firstName: "Maria",
        lastName: "D'Ávila",
        email: "maria@exemplo.org",
        password: 'se"nh\\a',
        phone: "+5521999999999",
      },
    })
  })

  it("não manda phone quando o telefone não vem", async () => {
    axios.mockResolvedValue(created())
    const { req, res } = createMocks({ query: query() })

    await handler(req, res)

    expect(axios.mock.calls[0][0].data.variables.input).not.toHaveProperty("phone")
  })

  it('troca o texto "null" por string vazia', async () => {
    axios.mockResolvedValue(created())
    const { req, res } = createMocks({ query: query({ l: b64("null") }) })

    await handler(req, res)

    expect(axios.mock.calls[0][0].data.variables.input.lastName).toBe("")
  })

  it("500 com os erros de validação do formulário", async () => {
    const errors = [{ field: "email", messages: ["já cadastrado"] }]
    axios.mockResolvedValue(created(errors))
    const { req, res } = createMocks({ query: query() })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ errors, success: false })
  })

  it("500 com os erros do GraphQL", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "boom" }]))
    const { req, res } = createMocks({ query: query() })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err", success: false, message: [{ message: "boom" }] })
  })

  it("500 quando a mutation devolve null", async () => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: null }))
    const { req, res } = createMocks({ query: query() })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err", success: false })
  })

  it("500 genérico quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: query() })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err", success: false })
  })
})
