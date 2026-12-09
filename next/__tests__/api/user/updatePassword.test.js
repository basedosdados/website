import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/updatePassword"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const tricky = 'nova"senha\\'

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/updatePassword", () => {
  it("escreve o id na mutation e manda a senha em variables, com o token do cookie", async () => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: { clientMutationId: null } }))
    const { req, res } = createMocks({ query: { b: b64("10"), p: b64(tricky) }, cookies: { token: "tok" } })

    await handler(req, res)

    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.variables).toEqual({ password: tricky })
    expect(call.data.query).not.toContain(tricky)
    expect(call.data.query).toContain('input: { id: "10", password: $password }')
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
  })

  it("500 com os erros do GraphQL", async () => {
    const errors = [{ message: "boom" }]
    axios.mockResolvedValue(gqlErrors(errors))
    const { req, res } = createMocks({ query: { b: b64("10"), p: b64("x") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: errors })
  })

  it("500 quando a mutation devolve null", async () => {
    axios.mockResolvedValue(gqlResponse({ CreateUpdateAccount: null }))
    const { req, res } = createMocks({ query: { b: b64("10"), p: b64("x") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
  })

  it("500 quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { b: b64("10"), p: b64("x") } })

    await handler(req, res)

    expect(res.body).toEqual({ error: "err" })
  })
})
