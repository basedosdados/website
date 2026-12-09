import { localeSuffix } from "../../lib/graphqlLocale"

describe("localeSuffix", () => {
  it.each([
    ["pt", "Pt"],
    ["en", "En"],
    ["es", "Es"],
  ])("%s vira %s", (locale, expected) => {
    expect(localeSuffix(locale)).toBe(expected)
  })

  it.each([undefined, null, "", "fr", "PT", "pt } allAccount {", "en\n"])(
    "%s cai no português",
    (locale) => {
      expect(localeSuffix(locale)).toBe("Pt")
    }
  )
})
