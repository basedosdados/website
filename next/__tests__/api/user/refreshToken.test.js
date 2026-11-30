import { vi } from "vitest"
import { request } from "graphql-request"
import handler from "../../../pages/api/user/refreshToken"
import { createMocks } from "../helpers"

vi.mock("graphql-request", () => ({ request: vi.fn(), gql: (strings) => strings.join("") }))

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  request.mockReset()
})

describe("/api/user/refreshToken", () => {
  it("renova o token, passando ele em variables, e grava o novo no cookie", async () => {
    request.mockResolvedValue({ refreshToken: { token: "novo", payload: {}, refreshExpiresIn: 1 } })
    const { req, res } = createMocks({ cookies: { token: "velho" } })

    await handler(req, res)

    expect(request).toHaveBeenCalledWith(expect.stringMatching(/\/api\/v1\/graphql$/), expect.stringContaining("refreshToken"), { token: "velho" })
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
    expect(res.headers["Set-Cookie"]).toMatch(/^token=novo;/)
  })

  it("401 sem token, sem chamar o backend", async () => {
    const { req, res } = createMocks()

    await handler(req, res)

    expect(res.statusCode).toBe(401)
    expect(res.body).toEqual({ error: "Missing authentication token", success: false })
    expect(request).not.toHaveBeenCalled()
  })

  it.each([
    ["a requisição falha", () => request.mockRejectedValue(new Error("expired"))],
    ["o backend devolve refreshToken null", () => request.mockResolvedValue({ refreshToken: null })],
  ])("500 sem gravar cookie quando %s", async (_, arrange) => {
    arrange()
    const { req, res } = createMocks({ cookies: { token: "velho" } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err", success: false })
    expect(res.headers["Set-Cookie"]).toBeUndefined()
  })

  it("405 para outros métodos", async () => {
    const { req, res } = createMocks({ method: "PUT", cookies: { token: "velho" } })

    await handler(req, res)

    expect(res.statusCode).toBe(405)
    expect(res.headers.Allow).toEqual(["GET", "POST"])
  })
})
