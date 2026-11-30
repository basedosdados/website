import { vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/stripe/getPlans"
import { createMocks, gqlResponse, gqlErrors } from "../helpers"

vi.mock("axios")

const edge = (node) => ({ node: { isActive: true, region: "br", ...node } })

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("GET /api/stripe/getPlans", () => {
  it("devolve os preços ativos e não manda token", async () => {
    const edges = [edge({ _id: "pro", productSlug: "bd_pro" }), edge({ _id: "bot", productSlug: "chatbot" })]
    axios.mockResolvedValue(gqlResponse({ allStripePrice: { edges } }))
    const { req, res } = createMocks()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ data: edges, success: true })
    const call = axios.mock.calls[0][0]
    expect(call.method).toBe("POST")
    expect(call.url).toMatch(/\/api\/v1\/graphql$/)
    expect(call.headers).toBeUndefined()
    expect(call.data.query).toContain("allStripePrice (active: true)")
  })

  it("tira os preços do Empresas, que é vendido pelo comercial", async () => {
    axios.mockResolvedValue(
      gqlResponse({
        allStripePrice: {
          edges: [
            edge({ _id: "pro", productSlug: "bd_pro", productName: "BD Pro" }),
            edge({ _id: "emp_slug", productSlug: "bd_pro_empresas", productName: "Plano" }),
            edge({ _id: "emp_name", productSlug: "outro", productName: "BD Pro Empresas" }),
          ],
        },
      }),
    )
    const { req, res } = createMocks()

    await handler(req, res)

    expect(res.body.data.map(({ node }) => node._id)).toEqual(["pro"])
  })

  it("devolve lista vazia quando o backend não traz preços", async () => {
    axios.mockResolvedValue(gqlResponse({ allStripePrice: null }))
    const { req, res } = createMocks()

    await handler(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ data: [], success: true })
  })

  it("500 com os erros quando o GraphQL responde errors", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "boom" }]))
    const { req, res } = createMocks()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: [{ message: "boom" }], success: false })
  })

  it("500 com os erros quando o axios rejeita com errors no corpo", async () => {
    axios.mockRejectedValue({ response: { data: { errors: [{ message: "bad" }] } } })
    const { req, res } = createMocks()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: [{ message: "bad" }], success: false })
  })

  it("500 genérico quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks()

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err", success: false })
  })
})
