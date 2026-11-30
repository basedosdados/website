import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/stripe/validateStripeCoupon"
import { createMocks, b64, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const request = () =>
  createMocks({ query: { p: b64("price_1"), c: b64("PROMO10") }, cookies: { token: "tok" } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/stripe/validateStripeCoupon", () => {
  it("valida o cupom para o preço e devolve o resultado da mutation", async () => {
    const coupon = { isValid: true, discountAmount: 10, duration: "repeating", durationInMonths: 3, errors: [] }
    axios.mockResolvedValue(gqlResponse({ validateStripeCoupon: coupon }))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual(coupon)
    const call = axios.mock.calls[0][0]
    expect(call.headers).toEqual({ Authorization: "Bearer tok" })
    expect(call.data.variables).toEqual({ priceId: "price_1", coupon: "PROMO10" })
  })

  it("cupom inválido continua 200, com isValid false", async () => {
    const coupon = { isValid: false, errors: ["invalid_coupon"] }
    axios.mockResolvedValue(gqlResponse({ validateStripeCoupon: coupon }))
    const { req, res } = request()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual(coupon)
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
