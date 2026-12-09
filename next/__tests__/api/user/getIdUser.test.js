import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/getIdUser"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const authOk = gqlResponse({ authToken: { token: "service_tok" } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.stubEnv("BACKEND_AUTH_EMAIL", " service@bd.org ")
  vi.stubEnv("BACKEND_AUTH_PASSWORD", ' p"w\\ ')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("GET /api/user/getIdUser", () => {
  it("autentica a conta de serviço e busca o usuário pelo email, tudo em variables", async () => {
    axios
      .mockResolvedValueOnce(authOk)
      .mockResolvedValueOnce(gqlResponse({ allAccount: { edges: [{ node: { id: "QWNj", isActive: true } }] } }))
    const email = 'maria"@exemplo.org'
    const { req, res } = createMocks({ query: { p: b64(email) } })

    await handler(req, res)

    const auth = axios.mock.calls[0][0].data
    expect(auth.variables).toEqual({ email: "service@bd.org", password: 'p"w\\' })
    expect(auth.query).not.toContain("service@bd.org")

    const lookup = axios.mock.calls[1][0]
    expect(lookup.headers).toEqual({ Authorization: "Bearer service_tok" })
    expect(lookup.data.variables).toEqual({ email })
    expect(lookup.data.query).not.toContain(email)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ id: "QWNj", isActive: true })
  })

  it("500 quando a conta de serviço não autentica", async () => {
    axios.mockResolvedValueOnce(gqlErrors([{ message: "invalid credentials" }]))
    const { req, res } = createMocks({ query: { p: b64("a@b.org") } })

    await handler(req, res)

    expect(axios).toHaveBeenCalledTimes(1)
    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "invalid credentials" })
  })

  it("500 quando o usuário não existe", async () => {
    axios.mockResolvedValueOnce(authOk).mockResolvedValueOnce(gqlResponse({ allAccount: { edges: [] } }))
    const { req, res } = createMocks({ query: { p: b64("ninguem@b.org") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err, user not found" })
  })
})
