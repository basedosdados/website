import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/user/getUser"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const subscription = (stripeSubscription) => ({ node: { stripeSubscription, isActive: true } })

const accountWith = (internal) =>
  gqlResponse({
    allAccount: {
      edges: [
        {
          node: {
            id: "QWNjb3VudE5vZGU6MTA=",
            email: "maria@exemplo.org",
            isAdmin: false,
            internalSubscription: { edges: internal },
          },
        },
      ],
    },
  })

const request = () => createMocks({ query: { p: b64("10") }, cookies: { token: "tok" } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/user/getUser", () => {
  it("devolve a conta, buscada com o token do cookie", async () => {
    axios.mockResolvedValue(accountWith([]))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toMatchObject({ email: "maria@exemplo.org", isAdmin: false, internalSubscription: { edges: [] } })
    expect(axios.mock.calls[0][0].headers).toEqual({ Authorization: "Bearer tok" })
  })

  it("põe as assinaturas BD Pro e Empresas antes das outras, mantendo a ordem entre iguais", async () => {
    axios.mockResolvedValue(
      accountWith([
        subscription("chatbot"),
        subscription("bd_pro_empresas"),
        subscription(null),
        subscription("BD_PRO"),
      ]),
    )
    const { req, res } = request()

    await handler(req, res)

    expect(res.body.internalSubscription.edges.map(({ node }) => node.stripeSubscription)).toEqual([
      "bd_pro_empresas",
      "BD_PRO",
      "chatbot",
      null,
    ])
  })

  it("401 sem token, sem chamar o backend", async () => {
    const { req, res } = createMocks({ query: { p: b64("10") } })

    await handler(req, res)

    expect(res.statusCode).toBe(401)
    expect(res.body).toEqual({ error: "Missing authentication token" })
    expect(axios).not.toHaveBeenCalled()
  })

  it("500 com os erros do GraphQL", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "boom" }]))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: [{ message: "boom" }] })
  })

  it("500 genérico quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err" })
  })
})
