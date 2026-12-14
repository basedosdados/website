// @vitest-environment jsdom
import { vi } from "vitest"
import { fireEvent, screen } from "@testing-library/react"
import LanguageSelector from "../../components/atoms/LanguageSelector"
import { renderWithChakra } from "./render"

const router = vi.hoisted(() => ({
  locale: "pt",
  pathname: "/dataset/[dataset]",
  asPath: "/dataset/abc?table=1",
  push: () => {},
}))
vi.mock("next/router", () => ({ useRouter: () => router }))

beforeEach(() => {
  router.locale = "pt"
  router.push = vi.fn()
})

describe("LanguageSelector", () => {
  it.each([
    ["pt", "Português"],
    ["en", "English"],
    ["es", "Español"],
    ["fr", "Português"],
  ])("locale %s mostra %s", (locale, label) => {
    router.locale = locale
    renderWithChakra(<LanguageSelector />)

    expect(screen.getByRole("button", { name: "Language selector" })).toHaveTextContent(label)
  })

  it.each([
    ["English", "en"],
    ["Español", "es"],
    ["Português", "pt"],
  ])("escolher %s troca o idioma mantendo a página", async (label, locale) => {
    renderWithChakra(<LanguageSelector />)

    fireEvent.click(screen.getByRole("button", { name: "Language selector" }))
    fireEvent.click(await screen.findByRole("menuitem", { name: label }))

    expect(router.push).toHaveBeenCalledWith("/dataset/[dataset]", "/dataset/abc?table=1", { locale })
  })
})
