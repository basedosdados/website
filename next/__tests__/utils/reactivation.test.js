import {
  getSubscriptionForProduct,
  canReactivateSubscription,
  getCampaignSubscriptionAction,
  canSwitchIntervalOnReactivation,
  getReactivationInterval,
} from "../../utils"

const withSubscriptions = (nodes, extra = {}) => ({
  internalSubscription: { edges: nodes.map((node) => ({ node })) },
  ...extra,
})

const CANCELED = "2026-11-01T00:00:00Z"

describe("getSubscriptionForProduct", () => {
  const chatbot = { stripeSubscription: "BD_Chatbot" }
  const pro = { stripeSubscription: "bd_pro" }
  const empresas = { stripeSubscription: "bd_pro_empresas" }

  it("encontra a assinatura do chatbot sem diferenciar maiúsculas", () => {
    expect(getSubscriptionForProduct(withSubscriptions([pro, chatbot]), "chatbot")).toBe(chatbot)
  })

  it("encontra a assinatura BD Pro e BD Pro Empresas", () => {
    expect(getSubscriptionForProduct(withSubscriptions([chatbot, pro]), "bd_pro")).toBe(pro)
    expect(getSubscriptionForProduct(withSubscriptions([empresas]), "bd_pro")).toBe(empresas)
  })

  it("no BD Pro, cai em subscriptionSet quando não há internalSubscription", () => {
    const legacy = { canceledAt: CANCELED }
    const user = { subscriptionSet: { edges: [{ node: legacy }] } }
    expect(getSubscriptionForProduct(user, "bd_pro")).toBe(legacy)
  })

  it("no chatbot, não usa subscriptionSet", () => {
    const user = { subscriptionSet: { edges: [{ node: {} }] } }
    expect(getSubscriptionForProduct(user, "chatbot")).toBeNull()
  })

  it("devolve null sem assinatura, sem usuário ou produto desconhecido", () => {
    expect(getSubscriptionForProduct(withSubscriptions([pro]), "chatbot")).toBeNull()
    expect(getSubscriptionForProduct(null, "bd_pro")).toBeNull()
    expect(getSubscriptionForProduct(withSubscriptions([pro, chatbot]), "outro")).toBeNull()
  })
})

describe("canReactivateSubscription", () => {
  it("chatbot cancelado pode ser reativado", () => {
    const user = withSubscriptions([{ stripeSubscription: "chatbot", canceledAt: CANCELED }])
    expect(canReactivateSubscription(user, "chatbot")).toBe(true)
  })

  it("chatbot ativo, ou sem assinatura, não pode", () => {
    expect(canReactivateSubscription(withSubscriptions([{ stripeSubscription: "chatbot" }]), "chatbot")).toBe(false)
    expect(canReactivateSubscription(withSubscriptions([]), "chatbot")).toBe(false)
  })

  it("BD Pro cancelado pode ser reativado", () => {
    const user = withSubscriptions(
      [{ stripeSubscription: "bd_pro", canceledAt: CANCELED }],
      { proSubscription: "bd_pro" }
    )
    expect(canReactivateSubscription(user, "bd_pro")).toBe(true)
  })

  it("BD Pro ativo não pode", () => {
    const user = withSubscriptions([{ stripeSubscription: "bd_pro" }], { proSubscription: "bd_pro" })
    expect(canReactivateSubscription(user, "bd_pro")).toBe(false)
  })

  it("BD Pro Empresas cancelado não pode: é gerido manualmente pela equipe, fora do site", () => {
    const user = withSubscriptions(
      [{ stripeSubscription: "bd_pro_empresas", canceledAt: CANCELED }],
      { proSubscription: "bd_pro_empresas" }
    )
    expect(canReactivateSubscription(user, "bd_pro")).toBe(false)
  })

  it("exige proSubscription mesmo com assinatura cancelada na lista", () => {
    const user = withSubscriptions([{ stripeSubscription: "bd_pro", canceledAt: CANCELED }])
    expect(canReactivateSubscription(user, "bd_pro")).toBe(false)
  })

  it("produto desconhecido não pode", () => {
    expect(canReactivateSubscription(withSubscriptions([{ canceledAt: CANCELED }]), "outro")).toBe(false)
  })
})

describe("getCampaignSubscriptionAction", () => {
  it("sem assinatura do produto: checkout", () => {
    expect(getCampaignSubscriptionAction(null, "chatbot")).toBe("checkout")
    expect(getCampaignSubscriptionAction({}, "bd_pro")).toBe("checkout")
    const onlyPro = withSubscriptions([{ stripeSubscription: "bd_pro" }], { proSubscription: "bd_pro" })
    expect(getCampaignSubscriptionAction(onlyPro, "chatbot")).toBe("checkout")
  })

  it("assinatura cancelada: reactivate", () => {
    const chatbot = withSubscriptions([{ stripeSubscription: "chatbot", canceledAt: CANCELED }])
    expect(getCampaignSubscriptionAction(chatbot, "chatbot")).toBe("reactivate")

    const pro = withSubscriptions(
      [{ stripeSubscription: "bd_pro", canceledAt: CANCELED }],
      { proSubscription: "bd_pro" }
    )
    expect(getCampaignSubscriptionAction(pro, "bd_pro")).toBe("reactivate")
  })

  it("assinatura ativa: dismiss", () => {
    const chatbot = withSubscriptions([{ stripeSubscription: "chatbot" }])
    expect(getCampaignSubscriptionAction(chatbot, "chatbot")).toBe("dismiss")
  })

  it("BD Pro Empresas cancelado: dismiss (gerido manualmente, sem reativação pelo site)", () => {
    const user = withSubscriptions(
      [{ stripeSubscription: "bd_pro_empresas", canceledAt: CANCELED }],
      { proSubscription: "bd_pro_empresas" }
    )
    expect(getCampaignSubscriptionAction(user, "bd_pro")).toBe("dismiss")
  })

  it("qualquer produto diferente de bd_pro é tratado como chatbot", () => {
    const chatbot = withSubscriptions([{ stripeSubscription: "chatbot" }])
    expect(getCampaignSubscriptionAction(chatbot, "outro")).toBe("dismiss")
  })
})

describe("canSwitchIntervalOnReactivation", () => {
  const trialing = { stripeSubscriptionStatus: "trialing" }
  const active = { stripeSubscriptionStatus: "active" }

  it("só o chatbot em trial pode trocar de intervalo", () => {
    expect(canSwitchIntervalOnReactivation(trialing, "chatbot")).toBe(true)
    expect(canSwitchIntervalOnReactivation(active, "chatbot")).toBe(false)
    expect(canSwitchIntervalOnReactivation(trialing, "bd_pro")).toBe(false)
    expect(canSwitchIntervalOnReactivation(null, "chatbot")).toBe(false)
  })
})

describe("getReactivationInterval", () => {
  const trialingMonth = { stripeSubscriptionStatus: "trialing", planInterval: "month" }
  const activeMonth = { stripeSubscriptionStatus: "active", planInterval: "month" }

  it("chatbot em trial aceita o intervalo pedido", () => {
    expect(getReactivationInterval(trialingMonth, "chatbot", "year")).toBe("year")
    expect(getReactivationInterval(trialingMonth, "chatbot", "month")).toBe("month")
  })

  it("chatbot em trial ignora intervalo inválido e mantém o atual", () => {
    expect(getReactivationInterval(trialingMonth, "chatbot", "week")).toBe("month")
    expect(getReactivationInterval(trialingMonth, "chatbot", undefined)).toBe("month")
  })

  it("fora do trial, ou no BD Pro, mantém o intervalo atual", () => {
    expect(getReactivationInterval(activeMonth, "chatbot", "year")).toBe("month")
    expect(getReactivationInterval(trialingMonth, "bd_pro", "year")).toBe("month")
  })

  it("sem planInterval, assume anual", () => {
    expect(getReactivationInterval({}, "bd_pro", "month")).toBe("year")
    expect(getReactivationInterval(null, "chatbot", "month")).toBe("year")
  })
})
