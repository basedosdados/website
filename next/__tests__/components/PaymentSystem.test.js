// @vitest-environment jsdom
import { vi } from "vitest"
import { fireEvent, screen, waitFor } from "@testing-library/react"
import PaymentSystem from "../../components/organisms/PaymentSystem"
import { renderWithChakra } from "./render"

const stripe = vi.hoisted(() => ({ confirmPayment: () => {}, confirmSetup: () => {} }))
const elements = vi.hoisted(() => ({ submit: () => {} }))

vi.mock("@stripe/stripe-js", () => ({ loadStripe: () => Promise.resolve({}) }))
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children, options }) => <div data-testid="elements" data-secret={options.clientSecret}>{children}</div>,
  PaymentElement: () => <div data-testid="payment-element" />,
  useStripe: () => stripe,
  useElements: () => elements,
}))

const PLAN = "price_123"
const confirmButton = () => screen.findByRole("button", { name: "username.confirmPayment" })

function mockRoutes(routes) {
  global.fetch = vi.fn((url) => {
    const path = url.split("?")[0]
    if (!(path in routes)) return Promise.reject(new Error(`rota inesperada: ${url}`))
    const route = routes[path]
    const { status = 200, body } = route?.status ? route : { body: route }
    return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })
  })
}

function query(callIndex = 0) {
  const params = new URL(global.fetch.mock.calls[callIndex][0], "http://x").searchParams
  return Object.fromEntries([...params].map(([k, v]) => [k, atob(v)]))
}

function setup(props = {}) {
  const handlers = {
    onSucess: vi.fn(),
    onErro: vi.fn(),
    isLoading: vi.fn(),
    onClientSecretReady: vi.fn(),
    onSetupError: vi.fn(),
  }
  const utils = renderWithChakra(<PaymentSystem plan={PLAN} {...handlers} {...props} />)
  return { ...handlers, ...utils }
}

beforeEach(() => {
  stripe.confirmPayment = vi.fn()
  stripe.confirmSetup = vi.fn()
  elements.submit = vi.fn().mockResolvedValue({})
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  delete global.fetch
})

describe("PaymentSystem: criação da assinatura", () => {
  it("mostra o esqueleto, cria a assinatura com plano e cupom e abre o formulário", async () => {
    mockRoutes({ "/api/stripe/createSubscription": "pi_123_secret" })
    const { isLoading, onClientSecretReady } = setup({ coupon: "BD10" })

    expect(isLoading).toHaveBeenCalledWith(true)
    expect(onClientSecretReady).toHaveBeenCalledWith({ isSetupIntent: false, isLoading: true })

    await confirmButton()
    expect(query()).toEqual({ p: PLAN, c: "BD10" })
    expect(screen.getByTestId("elements")).toHaveAttribute("data-secret", "pi_123_secret")
    expect(onClientSecretReady).toHaveBeenLastCalledWith({ isSetupIntent: false, isTrialStarted: false })
    expect(isLoading).toHaveBeenLastCalledWith(false)
  })

  it("client secret de SetupIntent (trial com cartão) é sinalizado", async () => {
    mockRoutes({ "/api/stripe/createSubscription": "seti_123_secret" })
    const { onClientSecretReady } = setup()

    await confirmButton()
    expect(query()).toEqual({ p: PLAN, c: "" })
    expect(onClientSecretReady).toHaveBeenLastCalledWith({ isSetupIntent: true, isTrialStarted: false })
  })

  it.each([
    ["500 com { error }", { status: 500, body: { error: "err" } }],
    ["200 com null", null],
    ["200 com algo que não é client secret", "boom"],
  ])("falha (%s): libera o carregamento e avisa onSetupError, sem abrir o formulário", async (_, route) => {
    mockRoutes({ "/api/stripe/createSubscription": route })
    const { onSetupError, isLoading, onClientSecretReady, container } = setup()

    await waitFor(() => expect(onSetupError).toHaveBeenCalledWith())
    expect(isLoading).toHaveBeenLastCalledWith(false)
    expect(onClientSecretReady).toHaveBeenCalledTimes(1)
    expect(container.querySelector("[data-testid=elements]")).toBeNull()
    expect(console.error).not.toHaveBeenCalled()
  })

  it("falha de rede: libera o carregamento e avisa onSetupError", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("network"))
    const { onSetupError, isLoading } = setup()

    await waitFor(() => expect(onSetupError).toHaveBeenCalledWith())
    expect(isLoading).toHaveBeenLastCalledWith(false)
  })

  it("não chama nada sem plano", () => {
    mockRoutes({})
    setup({ plan: undefined })

    expect(global.fetch).not.toHaveBeenCalled()
  })
})

describe("PaymentSystem: trial do chatbot", () => {
  it("trial iniciado sem cartão: não mostra formulário e avisa sucesso", async () => {
    mockRoutes({ "/api/stripe/startChatbotTrial": { started: true } })
    const { onSucess, onClientSecretReady, isLoading, container } = setup({ enableChatbotTrial: true })

    await waitFor(() => expect(onSucess).toHaveBeenCalledWith(true))
    expect(query()).toEqual({ p: PLAN })
    expect(onClientSecretReady).toHaveBeenLastCalledWith({ isSetupIntent: false, isTrialStarted: true })
    expect(isLoading).toHaveBeenLastCalledWith(false)
    expect(container.querySelector("[data-testid=elements]")).toBeNull()
  })

  it("trial não iniciado: segue para a assinatura com cartão", async () => {
    mockRoutes({
      "/api/stripe/startChatbotTrial": { started: false },
      "/api/stripe/createSubscription": "seti_123_secret",
    })
    const { onSucess } = setup({ enableChatbotTrial: true })

    await confirmButton()
    expect(global.fetch.mock.calls.map(([url]) => url.split("?")[0])).toEqual([
      "/api/stripe/startChatbotTrial",
      "/api/stripe/createSubscription",
    ])
    expect(onSucess).not.toHaveBeenCalled()
  })

  it("rota do trial falhando: segue para a assinatura com cartão", async () => {
    mockRoutes({
      "/api/stripe/startChatbotTrial": { status: 500, body: { error: "err" } },
      "/api/stripe/createSubscription": "seti_123_secret",
    })
    const { onSetupError } = setup({ enableChatbotTrial: true })

    await confirmButton()
    expect(onSetupError).not.toHaveBeenCalled()
  })
})

describe("PaymentSystem: reativação", () => {
  const reactivation = { userId: "70", type: "bd_pro", sendPrice: true }

  it("com client secret abre o formulário para confirmar o cartão", async () => {
    mockRoutes({ "/api/stripe/reactivateSubscription": { clientSecret: "seti_r_secret" } })
    const { onClientSecretReady } = setup({ reactivation, coupon: "X" })

    await confirmButton()
    expect(query()).toEqual({ p: "70", t: "bd_pro", pr: PLAN, c: "X" })
    expect(onClientSecretReady).toHaveBeenLastCalledWith({ isSetupIntent: true, isTrialStarted: false })
  })

  it("sem precisar de cartão: avisa sucesso sem o formulário", async () => {
    mockRoutes({ "/api/stripe/reactivateSubscription": { ok: true } })
    const { onSucess, isLoading } = setup({ reactivation: { ...reactivation, sendPrice: false } })

    await waitFor(() => expect(onSucess).toHaveBeenCalledWith(false))
    expect(query().pr).toBe("")
    expect(isLoading).toHaveBeenLastCalledWith(false)
  })

  it("erro da rota vai para onSetupError", async () => {
    mockRoutes({ "/api/stripe/reactivateSubscription": { ok: false, error: "no_canceled_subscription" } })
    const { onSetupError, onSucess } = setup({ reactivation })

    await waitFor(() => expect(onSetupError).toHaveBeenCalledWith("no_canceled_subscription"))
    expect(onSucess).not.toHaveBeenCalled()
  })

  it("falha de rede também vai para onSetupError", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("network"))
    const { onSetupError, isLoading } = setup({ reactivation })

    await waitFor(() => expect(onSetupError).toHaveBeenCalledWith(undefined))
    expect(isLoading).toHaveBeenLastCalledWith(false)
  })
})

describe("PaymentSystem: confirmação do pagamento", () => {
  async function submitWith(secret) {
    mockRoutes({ "/api/stripe/createSubscription": secret })
    const handlers = setup()
    fireEvent.click(await confirmButton())
    return handlers
  }

  it("PaymentIntent confirmado chama onSucess", async () => {
    stripe.confirmPayment.mockResolvedValue({ paymentIntent: { status: "succeeded" } })
    const { onSucess, onErro } = await submitWith("pi_123_secret")

    await waitFor(() => expect(onSucess).toHaveBeenCalled())
    expect(stripe.confirmPayment).toHaveBeenCalledWith({ elements, redirect: "if_required" })
    expect(stripe.confirmSetup).not.toHaveBeenCalled()
    expect(onErro).not.toHaveBeenCalled()
  })

  it("cartão recusado chama onErro", async () => {
    stripe.confirmPayment.mockResolvedValue({ error: { code: "card_declined" } })
    const { onSucess, onErro } = await submitWith("pi_123_secret")

    await waitFor(() => expect(onErro).toHaveBeenCalled())
    expect(onSucess).not.toHaveBeenCalled()
  })

  it("SetupIntent valida os campos e confirma o setup", async () => {
    stripe.confirmSetup.mockResolvedValue({ setupIntent: { status: "succeeded" } })
    const { onSucess } = await submitWith("seti_123_secret")

    await waitFor(() => expect(onSucess).toHaveBeenCalled())
    expect(elements.submit).toHaveBeenCalled()
    expect(stripe.confirmSetup).toHaveBeenCalledWith({
      elements,
      clientSecret: "seti_123_secret",
      redirect: "if_required",
    })
    expect(stripe.confirmPayment).not.toHaveBeenCalled()
  })

  const authFailure = {
    code: "payment_intent_authentication_failure",
    type: "invalid_request_error",
    message: "Não foi possível autenticar o pagamento.",
  }

  it.each([
    ["pi_123_secret", "confirmPayment"],
    ["seti_123_secret", "confirmSetup"],
  ])("erro que a Stripe não mostra no formulário (%s) aparece embaixo do botão", async (secret, method) => {
    stripe[method].mockResolvedValue({ error: authFailure })
    const { onSucess, onErro } = await submitWith(secret)

    expect(await screen.findByTestId("payment-error")).toHaveTextContent(authFailure.message)
    expect(await confirmButton()).toBeInTheDocument()
    expect(onSucess).not.toHaveBeenCalled()
    expect(onErro).not.toHaveBeenCalled()
  })

  it.each(["card_error", "validation_error"])("erro %s fica só no formulário da Stripe", async (type) => {
    stripe.confirmPayment.mockResolvedValue({ error: { code: "expired_card", type, message: "Seu cartão expirou." } })
    const { onErro } = await submitWith("pi_123_secret")

    await waitFor(() => expect(stripe.confirmPayment).toHaveBeenCalled())
    expect(await confirmButton()).toBeInTheDocument()
    expect(screen.queryByTestId("payment-error")).toBeNull()
    expect(onErro).not.toHaveBeenCalled()
  })

  it("tentar de novo limpa a mensagem anterior", async () => {
    stripe.confirmPayment
      .mockResolvedValueOnce({ error: authFailure })
      .mockResolvedValueOnce({ paymentIntent: { status: "succeeded" } })
    const { onSucess } = await submitWith("pi_123_secret")
    await screen.findByTestId("payment-error")

    fireEvent.click(await confirmButton())

    await waitFor(() => expect(onSucess).toHaveBeenCalled())
    expect(screen.queryByTestId("payment-error")).toBeNull()
  })

  it("SetupIntent com campos inválidos para no submit, sem confirmar", async () => {
    elements.submit.mockResolvedValue({ error: { type: "validation_error", message: "Número incompleto." } })
    const { onSucess, onErro } = await submitWith("seti_123_secret")

    await waitFor(() => expect(elements.submit).toHaveBeenCalled())
    expect(await confirmButton()).toBeInTheDocument()
    expect(stripe.confirmSetup).not.toHaveBeenCalled()
    expect(onSucess).not.toHaveBeenCalled()
    expect(onErro).not.toHaveBeenCalled()
  })
})
