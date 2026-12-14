// @vitest-environment jsdom
import { vi } from "vitest"
import { fireEvent, screen } from "@testing-library/react"
import PhoneInput from "../../components/molecules/PhoneInput"
import { PhoneCountries } from "../../utils"
import { renderWithChakra } from "./render"

const router = vi.hoisted(() => ({ locale: "pt" }))
vi.mock("next/router", () => ({ useRouter: () => router }))

function setup(props = {}) {
  const onChange = vi.fn()
  const onCallingCodeChange = vi.fn()
  renderWithChakra(
    <PhoneInput
      callingCode="55"
      value=""
      onChange={onChange}
      onCallingCodeChange={onCallingCodeChange}
      {...props}
    />
  )
  return { onChange, onCallingCodeChange, input: screen.getByRole("textbox") }
}

afterEach(() => {
  router.locale = "pt"
})

describe("PhoneInput", () => {
  it("em português mostra só o campo, com o placeholder do Brasil", () => {
    const { input } = setup()

    expect(screen.queryByRole("combobox")).toBeNull()
    expect(input).toHaveAttribute("placeholder", "(11) 9 9999-9999")
    expect(input).toHaveAttribute("type", "tel")
  })

  it("formata o que é digitado com o código do país", () => {
    const { onChange, input } = setup()

    fireEvent.change(input, { target: { value: "11987654321" } })

    expect(onChange).toHaveBeenCalledWith("(11) 9 8765-4321")
  })

  it("apagar um caractere de formatação remove o último dígito", () => {
    const { onChange, input } = setup({ value: "(11) 9 8765-4321" })

    fireEvent.change(input, { target: { value: "(11 9 8765-4321" } })

    expect(onChange).toHaveBeenCalledWith("(11) 9 8765-432")
  })

  it("marca o campo opcional no placeholder", () => {
    const { input } = setup({ optional: true })

    expect(input).toHaveAttribute("placeholder", "(11) 9 9999-9999 signup.optionalParenthetical")
  })

  it.each(["en", "es"])("em %s mostra o seletor de país", (locale) => {
    router.locale = locale
    const { onCallingCodeChange, input } = setup({ callingCode: "1" })

    const select = screen.getByRole("combobox", { name: "signup.phoneCallingCode" })
    expect(select).toHaveValue("1")
    expect(screen.getAllByRole("option")).toHaveLength(PhoneCountries.length)
    expect(input).toHaveAttribute("placeholder", "(555) 123-4567")

    fireEvent.change(select, { target: { value: "34" } })
    expect(onCallingCodeChange).toHaveBeenCalledWith("34")
  })

  it("código de país desconhecido usa o Brasil", () => {
    const { input } = setup({ callingCode: "999" })

    expect(input).toHaveAttribute("placeholder", "(11) 9 9999-9999")
  })
})
