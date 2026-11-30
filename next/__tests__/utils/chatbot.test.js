// @vitest-environment jsdom
import { vi } from "vitest"
import cookies from "js-cookie"
import {
  fetchChatbotPlan,
  redirectToChatbotCheckout,
  getUserFromCookie,
  trackNavigateToChatbotLp,
} from "../../utils"

const chatbotPrice = (id, interval) => ({
  node: { _id: id, productSlug: "chatbot", interval, region: "br", isActive: true },
})

const plansResponse = {
  success: true,
  data: [chatbotPrice("bot_m", "month"), chatbotPrice("bot_y", "year")],
}

function mockFetch(impl) {
  const fetchMock = vi.fn(impl)
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

function mockPlansResponse(body) {
  return mockFetch(() => Promise.resolve({ json: () => Promise.resolve(body) }))
}

function clearAllCookies() {
  Object.keys(cookies.get()).forEach((name) => cookies.remove(name, { path: "/" }))
}

function setSearch(search) {
  window.history.replaceState({}, "", `/${search}`)
}

beforeEach(() => {
  clearAllCookies()
  setSearch("")
  window.sessionStorage.clear()
  window.localStorage.clear()
  vi.spyOn(console, "warn").mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("getUserFromCookie", () => {
  it("lê o usuário do cookie userBD", () => {
    cookies.set("userBD", JSON.stringify({ id: "1" }))
    expect(getUserFromCookie()).toEqual({ id: "1" })
  })

  it.each([
    ["ausente", null],
    ['"undefined"', "undefined"],
    ["JSON inválido", "{oops"],
  ])("devolve null com cookie %s", (_, value) => {
    if (value !== null) cookies.set("userBD", value)
    expect(getUserFromCookie()).toBeNull()
  })
})

describe("fetchChatbotPlan", () => {
  it("busca o plano anual por padrão", async () => {
    const fetchMock = mockPlansResponse(plansResponse)
    expect((await fetchChatbotPlan())._id).toBe("bot_y")
    expect(fetchMock).toHaveBeenCalledWith("/api/stripe/getPlans", { method: "GET" })
  })

  it("busca o plano mensal quando pedido", async () => {
    mockPlansResponse(plansResponse)
    expect((await fetchChatbotPlan("month"))._id).toBe("bot_m")
  })

  it("devolve null quando a API não tem sucesso", async () => {
    mockPlansResponse({ success: false })
    expect(await fetchChatbotPlan()).toBeNull()
  })

  it("devolve null quando o plano não existe", async () => {
    mockPlansResponse({ success: true, data: [] })
    expect(await fetchChatbotPlan()).toBeNull()
  })

  it("devolve null quando o fetch falha", async () => {
    mockFetch(() => Promise.reject(new Error("network")))
    expect(await fetchChatbotPlan()).toBeNull()
  })
})

describe("redirectToChatbotCheckout", () => {
  const makeRouter = () => ({ push: vi.fn() })

  it("usuário logado com plano: grava plan_selected e abre Planos e Pagamento", async () => {
    mockPlansResponse(plansResponse)
    cookies.set("userBD", JSON.stringify({ id: "1" }))
    const router = makeRouter()

    await redirectToChatbotCheckout(router, { interval: "month" })

    expect(cookies.get("plan_selected")).toBe("bot_m")
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/user",
      query: { plans_and_payment: "" },
    })
  })

  it("usuário logado sem plano: abre Planos e Pagamento com checkout=chatbot", async () => {
    mockPlansResponse({ success: false })
    cookies.set("userBD", JSON.stringify({ email: "a@b.c" }))
    const router = makeRouter()

    await redirectToChatbotCheckout(router)

    expect(cookies.get("plan_selected")).toBeUndefined()
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/user",
      query: { plans_and_payment: "", checkout: "chatbot" },
    })
  })

  it("usuário deslogado: guarda a página atual e vai para o login", async () => {
    mockPlansResponse(plansResponse)
    setSearch("chatbot?x=1")
    const router = makeRouter()

    await redirectToChatbotCheckout(router)

    expect(cookies.get("plan_selected")).toBe("bot_y")
    expect(window.localStorage.getItem("previousPath")).toBe(window.location.href)
    expect(router.push).toHaveBeenCalledWith("/user/login")
  })
})

describe("trackNavigateToChatbotLp", () => {
  it("envia o evento com os dados do usuário e da página", () => {
    cookies.set("userBD", JSON.stringify({ id: "1", proSubscription: "bd_pro" }))
    setSearch("dataset")

    trackNavigateToChatbotLp({ value: "cta", placement: "desktop_header_right" })

    expect(window.dataLayer).toEqual([
      {
        event: "navigating_to_chatbot_lp",
        value: "cta",
        menu_placement: "desktop_header_right",
        is_mobile: false,
        is_logged_in: true,
        is_bd_pro: true,
        page_path: "/dataset",
      },
    ])
  })

  it("considera mobile os placements que não são de desktop", () => {
    trackNavigateToChatbotLp({ value: "cta", placement: "mobile_menu", pagePath: "/x" })
    expect(window.dataLayer[0]).toMatchObject({
      is_mobile: true,
      is_logged_in: false,
      is_bd_pro: false,
      page_path: "/x",
    })
  })

  it("respeita isMobile explícito", () => {
    trackNavigateToChatbotLp({ placement: "desktop_header_right", isMobile: true })
    expect(window.dataLayer[0].is_mobile).toBe(true)
  })
})

describe("consumeChatbotTrialFollowup", () => {
  async function loadConsume() {
    vi.resetModules()
    return (await import("../../utils")).consumeChatbotTrialFollowup
  }

  const followupQuery = { utm_campaign: "chatbot_trial_followup", utm_source: "email" }

  it("envia o evento uma única vez por sessão", async () => {
    const consume = await loadConsume()

    await consume({ query: followupQuery })
    await consume({ query: followupQuery })

    expect(window.dataLayer).toEqual([
      {
        event: "chatbot_trial_followup",
        value: "email",
        utm_campaign: "chatbot_trial_followup",
        utm_source: "email",
        is_logged_in: false,
      },
    ])
    expect(window.sessionStorage.getItem("bd_chatbot_trial_followup_tracked")).toBe("1")
  })

  it("não reenvia se a sessão já registrou o evento", async () => {
    window.sessionStorage.setItem("bd_chatbot_trial_followup_tracked", "1")
    const consume = await loadConsume()

    await consume({ query: followupQuery })

    expect(window.dataLayer).toEqual([])
  })

  it("lê a UTM da URL quando não está no query do router", async () => {
    setSearch("?utm_campaign=chatbot_trial_followup&utm_medium=mail")
    cookies.set("userBD", JSON.stringify({ id: "1" }))
    const consume = await loadConsume()

    await consume({ query: {} })

    expect(window.dataLayer[0]).toMatchObject({
      utm_campaign: "chatbot_trial_followup",
      utm_medium: "mail",
      is_logged_in: true,
    })
  })

  it("ignora outras campanhas e router ausente", async () => {
    const consume = await loadConsume()

    await consume({ query: { utm_campaign: "outra" } })
    await consume(null)

    expect(window.dataLayer).toEqual([])
  })
})
