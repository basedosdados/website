import { vi } from "vitest"
import axios from "axios"
import handler, { getSubscriptionIdByAccount } from "../../../pages/api/stripe/removeSubscription"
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

const deleted = (payload) => gqlResponse({ deleteStripeSubscription: payload })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("getSubscriptionIdByAccount", () => {
  it("acha a assinatura do chatbot", async () => {
    axios.mockResolvedValue(accountWith(["1", "bd_pro"], ["2", "chatbot"]))
    expect(await getSubscriptionIdByAccount("10", "tok", "chatbot")).toBe("2")
    expect(axios.mock.calls[0][0].headers).toEqual({ Authorization: "Bearer tok" })
    expect(axios.mock.calls[0][0].data.query).toContain('allAccount (id: "10")')
  })

  it("bd_pro também aceita a assinatura Empresas", async () => {
    axios.mockResolvedValue(accountWith(["1", "chatbot"], ["3", "BD_PRO_EMPRESAS"]))
    expect(await getSubscriptionIdByAccount("10", "tok", "bd_pro")).toBe("3")
  })

  it("sem tipo, devolve a primeira assinatura ativa", async () => {
    axios.mockResolvedValue(accountWith(["1", "chatbot"], ["2", "bd_pro"]))
    expect(await getSubscriptionIdByAccount("10", "tok", null)).toBe("1")
  })

  it("null quando não há assinatura do tipo pedido", async () => {
    axios.mockResolvedValue(accountWith(["1", "bd_pro"]))
    expect(await getSubscriptionIdByAccount("10", "tok", "chatbot")).toBeNull()
  })

  it.each(["", "abc", "10) { x }", '10" ) {', undefined])(
    "recusa id não numérico (%s) sem chamar o backend",
    async (id) => {
      expect(await getSubscriptionIdByAccount(id, "tok", "chatbot")).toBeNull()
      expect(axios).not.toHaveBeenCalled()
    },
  )

  it("null quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    expect(await getSubscriptionIdByAccount("10", "tok", "chatbot")).toBeNull()
  })
})

describe("GET /api/stripe/removeSubscription", () => {
  it("com t, procura a assinatura da conta e cancela ela", async () => {
    axios.mockResolvedValueOnce(accountWith(["7", "chatbot"])).mockResolvedValueOnce(deleted({ errors: [] }))
    const { req, res } = createMocks({ query: { p: b64("10"), t: b64("chatbot") }, cookies: { token: "tok" } })

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
    const mutation = axios.mock.calls[1][0]
    expect(mutation.data.query).toContain("deleteStripeSubscription")
    expect(mutation.data.variables).toEqual({ subscriptionId: "7" })
    expect(mutation.headers).toEqual({ Authorization: "Bearer tok" })
  })

  it("sem t, usa p direto como id da assinatura", async () => {
    axios.mockResolvedValue(deleted(null))
    const { req, res } = createMocks({ query: { p: b64("sub_42") } })

    await handler(req, res)

    expect(axios).toHaveBeenCalledOnce()
    expect(axios.mock.calls[0][0].data.variables).toEqual({ subscriptionId: "sub_42" })
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true })
  })

  it("404 quando a conta não tem assinatura do tipo", async () => {
    axios.mockResolvedValue(accountWith(["1", "bd_pro"]))
    const { req, res } = createMocks({ query: { p: b64("10"), t: b64("chatbot") } })

    await handler(req, res)

    expect(res.statusCode).toBe(404)
    expect(res.body).toEqual({ error: "subscription_not_found", success: false })
    expect(axios).toHaveBeenCalledOnce()
  })

  it("500 com os erros da mutation", async () => {
    axios.mockResolvedValue(deleted({ errors: ["not_allowed"] }))
    const { req, res } = createMocks({ query: { p: b64("sub_42") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: ["not_allowed"], success: false })
  })

  it("500 genérico quando a mutation falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { p: b64("sub_42") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err" })
  })
})
