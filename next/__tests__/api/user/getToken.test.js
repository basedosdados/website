import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/getToken"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const tricky = 'se"nha\\com{aspas}'

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/getToken", () => {
  it("manda email e senha em variables, fora do texto da query", async () => {
    axios.mockResolvedValue(gqlResponse({ authToken: { token: "tok", user: { id: "1", email: "a@b.org" } } }))
    const { req, res } = createMocks({ query: { a: b64("a@b.org"), q: b64(tricky) } })

    await handler(req, res)

    const { query, variables } = axios.mock.calls[0][0].data
    expect(variables).toEqual({ email: "a@b.org", password: tricky })
    expect(query).not.toContain(tricky)
    expect(query).not.toContain("a@b.org")
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ id: "1", email: "a@b.org" })
    expect(res.headers["Set-Cookie"]).toMatch(/^token=tok;/)
  })

  it("com s=true não grava o cookie (só confere a senha)", async () => {
    axios.mockResolvedValue(gqlResponse({ authToken: { token: "tok", user: { id: "1" } } }))
    const { req, res } = createMocks({ query: { a: b64("a@b.org"), q: b64("x"), s: "true" } })

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.headers["Set-Cookie"]).toBeUndefined()
  })

  it("500 quando o GraphQL devolve erros", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "Please enter valid credentials" }]))
    const { req, res } = createMocks({ query: { a: b64("a@b.org"), q: b64("errada") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.headers["Set-Cookie"]).toBeUndefined()
  })

  it("500 quando authToken vem null", async () => {
    axios.mockResolvedValue(gqlResponse({ authToken: null }))
    const { req, res } = createMocks({ query: { a: b64("a@b.org"), q: b64("x") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
  })

  it("500 quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { a: b64("a@b.org"), q: b64("x") } })

    await handler(req, res)

    expect(res.body).toEqual({ error: "err" })
  })
})
