import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import axios from "axios"
import handler from "../../../pages/api/tables/getTableColumns"
import { createMocks, gqlErrors } from "../helpers"

vi.mock("axios", () => ({ default: vi.fn() }))

const ID = "df7cf198-4889-4baf-bb77-4e0e28eb90ca"
const API_LIMIT = 100

const restColumns = (total) =>
  Array.from({ length: total }, (_, i) => ({ id: `c${i}`, name: `col_${i}`, description: `pt ${i}`, observations: null }))

const localizedNodes = (total) =>
  Array.from({ length: total }, (_, i) => ({
    _id: `c${i}`,
    name: `col_${i}`,
    descriptionPt: `pt ${i}`,
    descriptionEn: `en ${i}`,
    descriptionEs: `es ${i}`,
    observationsPt: null,
    observationsEn: null,
    observationsEs: null,
  }))

// Same behavior as the backend: rejects `first` above the limit with HTTP 200 + errors.
function mockBackend(total, { failAtOffset } = {}) {
  axios.mockImplementation(async ({ method, data }) => {
    if (method === "GET") return { data: restColumns(total) }
    const { first, offset } = data.variables
    if (first > API_LIMIT || offset === failAtOffset) {
      return gqlErrors([{ message: "exceeds the `first` limit of 100 records" }])
    }
    return {
      data: {
        data: {
          allColumn: {
            totalCount: total,
            edges: localizedNodes(total).slice(offset, offset + first).map((node) => ({ node })),
          },
        },
      },
    }
  })
}

const graphqlOffsets = () =>
  axios.mock.calls.map(([config]) => config).filter(({ method }) => method === "POST").map(({ data }) => data.variables.offset)

async function run(query = { id: ID }) {
  const { req, res } = createMocks({ query })
  await handler(req, res)
  return res
}

describe("getTableColumns", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    axios.mockReset()
  })

  it("responde 400 sem chamar o backend quando o id é inválido", async () => {
    const res = await run({ id: "abc" })
    expect(res.statusCode).toBe(400)
    expect(axios).not.toHaveBeenCalled()
  })

  it("junta as descrições traduzidas às colunas", async () => {
    mockBackend(2)
    const res = await run()
    expect(res.statusCode).toBe(200)
    expect(res.body.resource[1]).toMatchObject({ id: "c1", descriptionPt: "pt 1", descriptionEn: "en 1", descriptionEs: "es 1" })
    expect(graphqlOffsets()).toEqual([0])
  })

  it("traduz todas as colunas de tabelas acima do limite de 100 da API", async () => {
    mockBackend(455)
    const res = await run()
    expect(res.body.resource).toHaveLength(455)
    expect(res.body.resource.every((column, i) => column.descriptionEn === `en ${i}`)).toBe(true)
    expect(graphqlOffsets()).toEqual([0, 100, 200, 300, 400])
  })

  it("não pede uma página vazia quando o total é múltiplo do limite", async () => {
    mockBackend(200)
    await run()
    expect(graphqlOffsets()).toEqual([0, 100])
  })

  it.each([0, 100])("mantém as colunas em português e registra o erro se a página %i falhar", async (failAtOffset) => {
    mockBackend(150, { failAtOffset })
    const res = await run()
    expect(res.statusCode).toBe(200)
    expect(res.body.resource).toEqual(restColumns(150))
    expect(console.error).toHaveBeenCalledWith("Failed to fetch localized column fields:", expect.any(Error))
  })

  it("responde 500 quando o endpoint REST falha", async () => {
    mockBackend(1)
    const graphql = axios.getMockImplementation()
    axios.mockImplementation(async (config) => {
      if (config.method === "GET") throw new Error("network")
      return graphql(config)
    })
    const res = await run()
    expect(res.statusCode).toBe(500)
  })
})
