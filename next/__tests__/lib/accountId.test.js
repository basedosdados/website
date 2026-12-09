import { accountIdDigits, accountIdLiteral } from "../../lib/accountId"

describe("accountIdLiteral", () => {
  it("devolve o id entre aspas, no formato que o owner_required do backend procura", () => {
    expect(accountIdLiteral("70")).toBe('"70"')
    expect(accountIdLiteral(70)).toBe('"70"')
    expect(accountIdLiteral(" 70 ")).toBe('"70"')
  })

  it.each(["", null, undefined, "abc", "AccountNode:70", '70") { edges }', "7 0", "-1"])(
    "recusa %s",
    (id) => {
      expect(() => accountIdLiteral(id)).toThrow("Invalid account id")
    }
  )
})

describe("accountIdDigits", () => {
  it("devolve só os dígitos, sem aspas", () => {
    expect(accountIdDigits(10)).toBe("10")
  })

  it("recusa id não numérico", () => {
    expect(() => accountIdDigits("10, picture: null")).toThrow("Invalid account id")
  })
})
