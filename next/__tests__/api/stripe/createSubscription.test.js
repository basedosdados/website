import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/stripe/createSubscription"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/stripe/createSubscription", () => {
  it("cria a assinatura com o token do cookie e devolve o clientSecret", async () => {
    axios.mockResolvedValue(gqlResponse({ createStripeSubscription: { clientSecret: "cs_123" } }))
    const { req, res } = createMocks({
      query: { p: b64("price_1"), c: b64("PROMO") },
      cookies: { token: "tok" },
    })

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toBe("cs_123")
    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.variables).toEqual({ priceId: "price_1", coupon: "PROMO" })
  })

  it.each([
    ["ausente", undefined],
    ["vazio", ""],
    ["em base64 inválido", "%%%"],
  ])("manda coupon null quando o cupom está %s", async (_, c) => {
    axios.mockResolvedValue(gqlResponse({ createStripeSubscription: { clientSecret: "cs" } }))
    const { req, res } = createMocks({ query: { p: b64("price_1"), c } })

    await handler(req, res)

    expect(axios.mock.calls[0][0].data.variables).toEqual({ priceId: "price_1", coupon: null })
  })

  it("500 com os erros do GraphQL", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "card_declined" }]))
    const { req, res } = createMocks({ query: { p: b64("price_1") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: [{ message: "card_declined" }] })
  })

  it("500 genérico quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { p: b64("price_1") } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err" })
  })
})
