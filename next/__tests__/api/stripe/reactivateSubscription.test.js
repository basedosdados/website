import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/stripe/reactivateSubscription"
import { getSubscriptionIdByAccount } from "../../../pages/api/stripe/removeSubscription"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")
vi.mock("../../../pages/api/stripe/removeSubscription", () => ({ getSubscriptionIdByAccount: vi.fn() }))

const reactivated = (payload) => gqlResponse({ reactivateStripeSubscription: payload })

const request = (query = {}) =>
  createMocks({ query: { p: b64("10"), t: b64("chatbot"), ...query }, cookies: { token: "tok" } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  getSubscriptionIdByAccount.mockResolvedValue("sub_7")
})

afterEach(() => {
  vi.restoreAllMocks()
  getSubscriptionIdByAccount.mockReset()
})

describe("GET /api/stripe/reactivateSubscription", () => {
  it("procura a assinatura pelo usuário e tipo decodificados", async () => {
    axios.mockResolvedValue(reactivated({ ok: true, errors: [] }))
    const { req, res } = request()

    await handler(req, res)

    expect(getSubscriptionIdByAccount).toHaveBeenCalledWith("10", "tok", "chatbot")
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })

  it("manda priceId e coupon quando vêm na query, e null quando não vêm", async () => {
    axios.mockResolvedValue(reactivated({ ok: true }))

    await handler(...Object.values(request({ pr: b64("price_y"), c: b64("PROMO") })))
    await handler(...Object.values(request()))

    expect(axios.mock.calls[0][0].data.variables).toEqual({ subscriptionId: "sub_7", priceId: "price_y", coupon: "PROMO" })
    expect(axios.mock.calls[1][0].data.variables).toEqual({ subscriptionId: "sub_7", priceId: null, coupon: null })
    expect(axios.mock.calls[0][0].headers).toEqual({ Authorization: "Bearer tok" })
  })

  it("devolve o clientSecret quando o Stripe pede pagamento", async () => {
    axios.mockResolvedValue(reactivated({ ok: true, clientSecret: "cs_9" }))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ clientSecret: "cs_9" })
  })

  it("404 sem chamar a mutation quando não acha a assinatura", async () => {
    getSubscriptionIdByAccount.mockResolvedValue(null)
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(404)
    expect(res.body).toEqual({ error: "subscription_not_found" })
    expect(axios).not.toHaveBeenCalled()
  })

  it("404 quando p não é base64 válido", async () => {
    getSubscriptionIdByAccount.mockResolvedValue(null)
    const { req, res } = request({ p: "%%%" })

    await handler(req, res)

    expect(getSubscriptionIdByAccount).toHaveBeenCalledWith("", "tok", "chatbot")
    expect(res.statusCode).toBe(404)
  })

  it("400 com o primeiro erro de negócio da mutation", async () => {
    axios.mockResolvedValue(reactivated({ ok: false, errors: ["not_canceled", "outro"] }))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({ error: "not_canceled" })
  })

  it.each([
    ["o GraphQL responde errors", () => axios.mockResolvedValue(gqlErrors([{ message: "boom" }]))],
    ["a requisição falha", () => axios.mockRejectedValue(new Error("network"))],
    ["a mutation não devolve ok nem clientSecret", () => axios.mockResolvedValue(reactivated({ ok: false }))],
  ])("500 quando %s", async (_, arrange) => {
    arrange()
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err" })
  })
})
