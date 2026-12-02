import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/activeAccount"
import { createMocks } from "../helpers"

vi.mock("axios")

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/activeAccount", () => {
  it("200 quando o backend confirma a ativação", async () => {
    axios.post.mockResolvedValue({ status: 200 })
    const { req, res } = createMocks({ query: { q: "MTA", p: "abc-123" } })

    await handler(req, res)

    expect(axios.post.mock.calls[0][0]).toMatch(/\/account\/account_activate_confirm\/MTA\/abc-123\/$/)
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
  })

  it("500 quando o backend recusa (antes respondia 200)", async () => {
    axios.post.mockRejectedValue(new Error("400"))
    const { req, res } = createMocks({ query: { q: "MTA", p: "expirado" } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ success: false })
  })

  it("400 sem id ou token, sem chamar o backend", async () => {
    const { req, res } = createMocks({ query: { q: "MTA" } })

    await handler(req, res)

    expect(axios.post).not.toHaveBeenCalled()
    expect(res.statusCode).toBe(400)
  })

  it("codifica id e token para não mudar o caminho da URL", async () => {
    axios.post.mockResolvedValue({ status: 200 })
    const { req, res } = createMocks({ query: { q: "../x", p: "a/b?c" } })

    await handler(req, res)

    expect(axios.post.mock.calls[0][0]).toMatch(/\/account_activate_confirm\/\.\.%2Fx\/a%2Fb%3Fc\/$/)
  })
})
