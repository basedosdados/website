import { vi } from "vitest"
import axios from "axios"
import FormData from "form-data"
import deleteAccount from "../../../pages/api/user/deleteAccount"
import deletePictureProfile from "../../../pages/api/user/deletePictureProfile"
import changeUserGcpEmail from "../../../pages/api/user/changeUserGcpEmail"
import updatePictureProfile from "../../../pages/api/user/updatePictureProfile"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/deleteAccount", () => {
  it("manda o id em variables como ID! e devolve ok", async () => {
    axios.mockResolvedValue(gqlResponse({ DeleteAccount: { ok: true } }))
    const { req, res } = createMocks({ query: { p: b64("10") }, cookies: { token: "tok" } })

    await deleteAccount(req, res)

    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.query).toContain("$id: ID!")
    expect(call.data.variables).toEqual({ id: "10" })
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })

  it("500 com as mensagens quando o GraphQL devolve erros", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "permission denied" }]))
    const { req, res } = createMocks({ query: { p: b64("10") } })

    await deleteAccount(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ ok: false, errors: ["permission denied"] })
  })

  it("500 quando a mutation vem null", async () => {
    axios.mockResolvedValue(gqlResponse({ DeleteAccount: null }))
    const { req, res } = createMocks({ query: { p: b64("10") } })

    await deleteAccount(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ ok: false, errors: ["delete failed"] })
  })

  it("500 quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { p: b64("10") } })

    await deleteAccount(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ ok: false, errors: ["delete failed"] })
  })
})

describe("GET /api/user/deletePictureProfile", () => {
  it("manda o id em variables como ID!", async () => {
    axios.mockResolvedValue(gqlResponse({ DeleteAccountPictureMutation: { ok: true } }))
    const { req, res } = createMocks({ query: { p: b64("10") }, cookies: { token: "tok" } })

    await deletePictureProfile(req, res)

    const { query, variables } = axios.mock.calls[0][0].data
    expect(query).toContain("$id: ID!")
    expect(variables).toEqual({ id: "10" })
    expect(res.body).toEqual({ ok: true })
  })
})

describe("GET /api/user/changeUserGcpEmail", () => {
  it("manda o email em variables, usando o token do cookie", async () => {
    axios.mockResolvedValue(gqlResponse({ changeUserGcpEmail: { ok: true, errors: null } }))
    const email = 'x"y@gmail.com'
    const { req, res } = createMocks({ query: { p: b64(email) }, cookies: { token: "tok" } })

    await changeUserGcpEmail(req, res)

    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.variables).toEqual({ email })
    expect(call.data.query).not.toContain(email)
    expect(res.statusCode).toBe(200)
  })

  it("prefere o token passado em q", async () => {
    axios.mockResolvedValue(gqlResponse({ changeUserGcpEmail: { ok: true, errors: null } }))
    const { req, res } = createMocks({ query: { p: b64("a@gmail.com"), q: b64("outro") }, cookies: { token: "tok" } })

    await changeUserGcpEmail(req, res)

    expect(axios.mock.calls[0][0].headers).toEqual({ Authorization: "Bearer outro" })
  })
})

describe("POST /api/user/updatePictureProfile", () => {
  it("manda o id como variável na operação multipart", async () => {
    const append = vi.spyOn(FormData.prototype, "append")
    axios.mockResolvedValue({ data: { data: { CreateUpdateAccount: { account: { email: "a@b.org" } } } } })
    const { req, res } = createMocks({
      method: "POST",
      headers: { authorization: "Bearer tok" },
      body: { id: 10, fileBase64: Buffer.from("img").toString("base64") },
    })

    await updatePictureProfile(req, res)

    const operations = JSON.parse(append.mock.calls.find(([name]) => name === "operations")[1])
    expect(operations.query).toContain("$id: ID!")
    expect(operations.query).not.toMatch(/id:\s*10/)
    expect(operations.variables).toEqual({ id: "10", file: null })
    expect(res.statusCode).toBe(200)
  })
})
