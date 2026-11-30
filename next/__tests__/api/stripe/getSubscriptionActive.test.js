import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/stripe/getSubscriptionActive"
import { createMocks, b64, gqlResponse } from "../helpers"

vi.mock("axios")

const accountWith = (...stripeSubscriptions) =>
  gqlResponse({
    allAccount: {
      edges: [
        {
          node: {
            internalSubscription: {
              edges: stripeSubscriptions.map(([_id, stripeSubscription]) => ({ node: { _id, stripeSubscription } })),
            },
          },
        },
      ],
    },
  })

const request = (query) => createMocks({ query, cookies: { token: "tok" } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/stripe/getSubscriptionActive", () => {
  it("devolve o id da assinatura ativa do tipo pedido", async () => {
    axios.mockResolvedValue(accountWith(["1", "bd_pro"], ["2", "chatbot"]))
    const { req, res } = request({ p: b64("10"), t: b64("chatbot") })

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toBe("2")
    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.query).toContain('allAccount (id: "10")')
  })

  it("bd_pro também aceita a assinatura Empresas", async () => {
    axios.mockResolvedValue(accountWith(["1", "chatbot"], ["3", "bd_pro_empresas"]))
    const { req, res } = request({ p: b64("10"), t: b64("bd_pro") })

    await handler(req, res)

    expect(res.body).toBe("3")
  })

  it("sem t, devolve a primeira assinatura ativa", async () => {
    axios.mockResolvedValue(accountWith(["1", "chatbot"], ["2", "bd_pro"]))
    const { req, res } = request({ p: b64("10") })

    await handler(req, res)

    expect(res.body).toBe("1")
  })

  it("404 quando a conta não tem assinatura do tipo", async () => {
    axios.mockResolvedValue(accountWith(["1", "bd_pro"]))
    const { req, res } = request({ p: b64("10"), t: b64("chatbot") })

    await handler(req, res)

    expect(res.statusCode).toBe(404)
    expect(res.body).toEqual({ error: "subscription_not_found" })
  })

  it("404 sem chamar o backend quando o id não é numérico", async () => {
    const { req, res } = request({ p: b64('10") {'), t: b64("chatbot") })

    await handler(req, res)

    expect(res.statusCode).toBe(404)
    expect(axios).not.toHaveBeenCalled()
  })

  it("500 quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = request({ p: b64("10"), t: b64("chatbot") })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err" })
  })
})
