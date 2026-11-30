import { vi } from "vitest"
import handler from "../../../pages/api/user/validateToken"
import { verifySessionToken } from "../../../lib/requireChatbotAuth"
import { createMocks } from "../helpers"

vi.mock("../../../lib/requireChatbotAuth", () => ({ verifySessionToken: vi.fn() }))

afterEach(() => {
  verifySessionToken.mockReset()
})

describe("/api/user/validateToken", () => {
  it("200 com o acesso ao chatbot quando o token é válido", async () => {
    verifySessionToken.mockResolvedValue({ valid: true, has_chatbot_access: true })
    const { req, res } = createMocks({ cookies: { token: "tok" } })

    await handler(req, res)

    expect(verifySessionToken).toHaveBeenCalledWith("tok")
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true, has_chatbot_access: true })
  })

  it("aceita POST com o token no header", async () => {
    verifySessionToken.mockResolvedValue({ valid: true, has_chatbot_access: false })
    const { req, res } = createMocks({ method: "POST", headers: { authorization: "Bearer h_tok" } })

    await handler(req, res)

    expect(verifySessionToken).toHaveBeenCalledWith("h_tok")
    expect(res.body).toEqual({ success: true, has_chatbot_access: false })
  })

  it("401 quando o token é inválido ou expirou", async () => {
    verifySessionToken.mockResolvedValue({ valid: false })
    const { req, res } = createMocks({ cookies: { token: "old" } })

    await handler(req, res)

    expect(res.statusCode).toBe(401)
    expect(res.body).toEqual({ error: "Invalid or expired token", success: false })
  })

  it("401 sem token, sem consultar o backend", async () => {
    const { req, res } = createMocks()

    await handler(req, res)

    expect(res.statusCode).toBe(401)
    expect(res.body).toEqual({ error: "Missing authentication token", success: false })
    expect(verifySessionToken).not.toHaveBeenCalled()
  })

  it("405 para outros métodos", async () => {
    const { req, res } = createMocks({ method: "DELETE", cookies: { token: "tok" } })

    await handler(req, res)

    expect(res.statusCode).toBe(405)
    expect(res.headers.Allow).toEqual(["GET", "POST"])
  })
})
