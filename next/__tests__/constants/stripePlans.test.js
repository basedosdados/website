import { vi } from "vitest"
import { findPlan, selectPlans, planFilters, PlanKeys } from "../../constants/stripePlans"

const price = (overrides = {}) => ({
  node: {
    _id: "price_1",
    productSlug: "bd_pro",
    interval: "month",
    region: "br",
    isActive: true,
    ...overrides,
  },
})

let warn

beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {})
})

afterEach(() => {
  warn.mockRestore()
})

describe("findPlan", () => {
  it("encontra o preço por productSlug + interval + region", () => {
    const edges = [
      price({ _id: "year", interval: "year" }),
      price({ _id: "month" }),
      price({ _id: "chatbot", productSlug: "chatbot" }),
    ]
    expect(findPlan(edges, planFilters.bd_pro_month, "br", "bd_pro_month")._id).toBe("month")
    expect(warn).not.toHaveBeenCalled()
  })

  it("ignora o amount: um preço reprecificado continua sendo encontrado", () => {
    const edges = [price({ _id: "novo", amount: 9999 })]
    expect(findPlan(edges, planFilters.bd_pro_month)._id).toBe("novo")
  })

  it("compara sem diferenciar maiúsculas", () => {
    const edges = [price({ productSlug: "BD_PRO", interval: "Month", region: "BR" })]
    expect(findPlan(edges, { productSlug: "bd_pro", interval: "MONTH" }, "Br")).toBeDefined()
  })

  it("usa a região padrão (br) quando region é vazio", () => {
    expect(findPlan([price()], planFilters.bd_pro_month, "")).toBeDefined()
    expect(findPlan([price()], planFilters.bd_pro_month, undefined)).toBeDefined()
  })

  it("não aceita preço de outra região", () => {
    expect(findPlan([price({ region: "us" })], planFilters.bd_pro_month)).toBeUndefined()
  })

  it("não aceita preço sem metadata de região", () => {
    expect(findPlan([price({ region: undefined })], planFilters.bd_pro_month)).toBeUndefined()
  })

  it("ignora preço inativo, mas aceita isActive ausente", () => {
    expect(findPlan([price({ isActive: false })], planFilters.bd_pro_month)).toBeUndefined()
    expect(findPlan([price({ isActive: undefined })], planFilters.bd_pro_month)).toBeDefined()
  })

  it("avisa e devolve undefined quando não há match", () => {
    expect(findPlan([], planFilters.bd_pro_year, "br", "bd_pro_year")).toBeUndefined()
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0][0]).toContain('"bd_pro_year"')
  })

  it("aceita edges nulo ou com node ausente", () => {
    expect(findPlan(null, planFilters.bd_pro_month)).toBeUndefined()
    expect(findPlan([{}, { node: null }], planFilters.bd_pro_month)).toBeUndefined()
  })

  it("avisa e usa o primeiro quando há mais de um match", () => {
    const edges = [price({ _id: "a" }), price({ _id: "b" })]
    expect(findPlan(edges, planFilters.bd_pro_month, "br", "bd_pro_month")._id).toBe("a")
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0][0]).toContain("matched 2")
  })
})

describe("selectPlans", () => {
  const allEdges = [
    price({ _id: "pro_m", productSlug: "bd_pro", interval: "month" }),
    price({ _id: "pro_y", productSlug: "bd_pro", interval: "year" }),
    price({ _id: "bot_m", productSlug: "chatbot", interval: "month" }),
    price({ _id: "bot_y", productSlug: "chatbot", interval: "year" }),
  ]

  it("resolve todos os planos vendidos no site", () => {
    const plans = selectPlans(allEdges)
    expect(Object.keys(plans)).toEqual(PlanKeys)
    expect(plans.bd_pro_month._id).toBe("pro_m")
    expect(plans.bd_pro_year._id).toBe("pro_y")
    expect(plans.bd_chatbot_month._id).toBe("bot_m")
    expect(plans.bd_chatbot_year._id).toBe("bot_y")
  })

  it("deixa undefined o plano que faltar, sem afetar os outros", () => {
    const plans = selectPlans(allEdges.slice(1))
    expect(plans.bd_pro_month).toBeUndefined()
    expect(plans.bd_pro_year._id).toBe("pro_y")
    expect(warn).toHaveBeenCalledOnce()
  })

  it("respeita a região pedida", () => {
    const plans = selectPlans(allEdges, "us")
    expect(Object.values(plans).every((plan) => plan === undefined)).toBe(true)
  })

  it("aceita chamada sem argumentos", () => {
    expect(Object.keys(selectPlans())).toEqual(PlanKeys)
  })
})
