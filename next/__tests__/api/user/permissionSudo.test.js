import setPermissionSudo from "../../../pages/api/user/setPermissionSudo"
import getPermissionSudo from "../../../pages/api/user/getPermissionSudo"
import { createMocks, b64 } from "../helpers"

const cookieValue = (setCookie) => decodeURIComponent(setCookie.split(";")[0].replace(/^permission_sudo=/, ""))

describe("permission_sudo", () => {
  it.each([
    ["true", true],
    ["false", false],
  ])("set grava isAdmin=%s como booleano", (value, expected) => {
    const { req, res } = createMocks({ query: { p: b64(value), q: b64("a@b.org") } })

    setPermissionSudo(req, res)

    expect(JSON.parse(cookieValue(res.headers["Set-Cookie"]))).toEqual({ isAdmin: expected, email: "a@b.org" })
    expect(res.headers["Set-Cookie"]).toContain("HttpOnly")
  })

  it("get lê o mesmo formato que o set grava", () => {
    const set = createMocks({ query: { p: b64("true"), q: b64("a@b.org") } })
    setPermissionSudo(set.req, set.res)

    const cookie = set.res.headers["Set-Cookie"].split(";")[0]
    const { req, res } = createMocks({ headers: { cookie } })
    getPermissionSudo(req, res)

    expect(res.body).toEqual({ permission: { isAdmin: true, email: "a@b.org" } })
  })

  it.each([
    ["sem cookie", ""],
    ["JSON inválido", "permission_sudo=%7Bnope"],
    ["formato antigo (hasSudo em string)", `permission_sudo=${encodeURIComponent('{"hasSudo":"true","email":"a@b.org"}')}`],
  ])("get devolve null %s", (_, cookie) => {
    const { req, res } = createMocks({ headers: { cookie } })

    getPermissionSudo(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ permission: null })
  })
})
