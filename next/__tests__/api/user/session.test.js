import setSession from "../../../pages/api/user/setSession"
import clearSession from "../../../pages/api/user/clearSession"
import { createMocks } from "../helpers"

describe("POST /api/user/setSession", () => {
  it("grava o token do header Authorization num cookie httpOnly", async () => {
    const { req, res } = createMocks({ method: "POST", headers: { authorization: "Bearer tok" } })

    await setSession(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
    const cookie = res.headers["Set-Cookie"]
    expect(cookie).toMatch(/^token=tok;/)
    expect(cookie).toContain("HttpOnly")
    expect(cookie).toContain("SameSite=Lax")
  })

  it("aceita o token vindo no body", async () => {
    const { req, res } = createMocks({ method: "POST", body: { token: "body_tok" } })

    await setSession(req, res)

    expect(res.headers["Set-Cookie"]).toMatch(/^token=body_tok;/)
  })

  it("400 sem token, sem gravar cookie", async () => {
    const { req, res } = createMocks({ method: "POST" })

    await setSession(req, res)

    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({ error: "Missing authentication token", success: false })
    expect(res.headers["Set-Cookie"]).toBeUndefined()
  })

  it.each(["GET", "PUT", "DELETE"])("405 para %s", async (method) => {
    const { req, res } = createMocks({ method, headers: { authorization: "Bearer tok" } })

    await setSession(req, res)

    expect(res.statusCode).toBe(405)
    expect(res.headers.Allow).toEqual(["POST"])
    expect(res.headers["Set-Cookie"]).toBeUndefined()
  })
})

describe("/api/user/clearSession", () => {
  it.each(["GET", "POST"])("%s expira o cookie do token", async (method) => {
    const { req, res } = createMocks({ method })

    await clearSession(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
    expect(res.headers["Set-Cookie"]).toMatch(/^token=;/)
    expect(res.headers["Set-Cookie"]).toContain("Max-Age=-1")
  })

  it("405 para outros métodos", async () => {
    const { req, res } = createMocks({ method: "DELETE" })

    await clearSession(req, res)

    expect(res.statusCode).toBe(405)
    expect(res.headers.Allow).toEqual(["GET", "POST"])
  })
})
