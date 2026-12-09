import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/updateUser"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/updateUser", () => {
  it("escreve o id na mutation e manda o telefone em variables", async () => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors: [] } }))
    const { req, res } = createMocks({ query: { p: b64("10"), q: b64("+5521999999999") }, cookies: { token: "tok" } })

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ errors: [] })
    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.query).toContain('input: { id: "10", phone: $phone }')
    expect(call.data.variables).toEqual({ phone: "+5521999999999" })
  })

  it("sem q, manda phone null para limpar o telefone", async () => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors: [] } }))
    const { req, res } = createMocks({ query: { p: b64("10") } })

    await handler(req, res)

    expect(axios.mock.calls[0][0].data.variables).toEqual({ phone: null })
  })

  it.each(["abc", '10" ) {', ""])("recusa id não numérico (%s) sem chamar o backend", async (id) => {
    const { req, res } = createMocks({ query: { p: b64(id) } })

    await handler(req, res)

    expect(axios).not.toHaveBeenCalled()
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ errors: [{ field: "id", messages: ["invalid id"] }] })
  })

  it("devolve os erros de validação da mutation", async () => {
    const errors = [{ field: "phone", messages: ["inválido"] }]
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { errors } }))
    const { req, res } = createMocks({ query: { p: b64("10"), q: b64("123") } })

    await handler(req, res)

    expect(res.body).toEqual({ errors })
  })

  it("converte erros do GraphQL em erro de formulário", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "boom" }, { message: "bang" }]))
    const { req, res } = createMocks({ query: { p: b64("10") } })

    await handler(req, res)

    expect(res.body).toEqual({ errors: [{ field: "form", messages: ["boom", "bang"] }] })
  })

  it("erro de formulário genérico quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { p: b64("10") } })

    await handler(req, res)

    expect(res.body).toEqual({ errors: [{ field: "form", messages: ["update failed"] }] })
  })
})
