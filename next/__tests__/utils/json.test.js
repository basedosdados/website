import { formatJson, translate, repeat } from "../../utils"

describe("repeat", () => {
  it("repete a string n vezes", () => {
    expect(repeat("ab", 3)).toBe("ababab")
    expect(repeat("ab", 0)).toBe("")
  })
})

describe("formatJson", () => {
  it("indenta objetos e arrays com 4 espaços", () => {
    expect(formatJson('{"a":1,"b":[1,2]}')).toBe(
      '{\n    "a": 1,\n    "b": [\n        1,\n        2\n    ]\n}'
    )
  })

  it("preserva vírgulas, dois-pontos, chaves e espaços dentro de strings", () => {
    expect(formatJson('{"c":"x, y: {z}"}')).toBe('{\n    "c": "x, y: {z}"\n}')
  })

  it("não encerra a string em aspas escapadas", () => {
    expect(formatJson('{"a":"say \\"hi\\"","b":1}')).toBe(
      '{\n    "a": "say \\"hi\\"",\n    "b": 1\n}'
    )
  })

  it("descarta espaços e quebras de linha fora de strings", () => {
    expect(formatJson('{ "a" :\n\t1 }')).toBe(formatJson('{"a":1}'))
  })

  it("com replace, remove chaves, colchetes e aspas", () => {
    expect(formatJson('{"a":1,"b":[1,2]}', true)).toBe("\n    a: 1,\n    b: \n        1,\n        2\n    \n")
  })
})

describe("translate", () => {
  const keys = { a: "A" }
  const values = { x: "X" }

  it("traduz chave e valor quando há tradução", () => {
    expect(translate(keys, values, [["a", "x"]])).toEqual([["A", "X"]])
  })

  it("mantém chave e valor sem tradução", () => {
    expect(translate(keys, values, [["b", 3]])).toEqual([["b", 3]])
  })

  it("junta arrays com vírgula, traduzindo cada item", () => {
    expect(translate(keys, values, [["a", ["x", "z"]]])).toEqual([["A", "X, z"]])
  })

  it("formata objetos com formatJson sem chaves/aspas", () => {
    expect(translate(keys, values, [["c", { k: "v" }]])).toEqual([["c", "\n    k: v\n"]])
    expect(translate(keys, values, [["c", ["x", { k: 1 }]]])).toEqual([["c", "X, \n    k: 1\n"]])
  })
})
