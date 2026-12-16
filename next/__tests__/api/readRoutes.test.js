import { vi } from "vitest"
import axios from "axios"
import getRawDataSource from "../../pages/api/rawDataSources/getRawDataSource"
import getInformationRequest from "../../pages/api/informationRequests/getInformationRequest"
import getResearchPaper from "../../pages/api/researchPapers/getResearchPaper"
import getArea from "../../pages/api/areas/getArea"
import getAreas from "../../pages/api/areas/getAreas"
import getCountries from "../../pages/api/areas/getCountries"
import getAllThemes from "../../pages/api/themes/getAllThemes"
import getAllTeams from "../../pages/api/team/getAllTeams"
import getAllPeople from "../../pages/api/team/getAllPeople"
import getDataset from "../../pages/api/datasets/getDataset"
import { getListDatasets } from "../../pages/api/datasets/getListDatasets"
import invitedResearchersHandler, { getInvitedResearchersByStatus } from "../../pages/api/researchers/getInvitedResearchers"
import { cleanGraphQLResponse } from "../../utils"
import { createMocks, gqlResponse, gqlErrors } from "./helpers"

vi.mock("axios")

const ID = "9a2368e4-2fa6-4b42-88b7-026aa048f5ab"

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe.each([
  ["rawDataSources/getRawDataSource", getRawDataSource, "allRawdatasource"],
  ["informationRequests/getInformationRequest", getInformationRequest, "allInformationrequest"],
])("GET /api/%s", (_, handler, field) => {
  const node = { _id: ID, nameEn: "Name", tags: { edges: [{ node: { slug: "a" } }] } }

  it("manda o id em variables, usa o idioma pedido e achata a resposta", async () => {
    axios.mockResolvedValue(gqlResponse({ [field]: { edges: [{ node }] } }))
    const { req, res } = createMocks({ query: { id: ID, locale: "en" } })

    await handler(req, res)

    const { query, variables } = axios.mock.calls[0][0].data
    expect(variables).toEqual({ id: ID })
    expect(query).toContain(`${field} (id: $id)`)
    expect(query).toContain("nameEn")
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ resource: cleanGraphQLResponse(node), success: true })
  })

  it("500 com os erros do GraphQL", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "boom" }]))
    const { req, res } = createMocks({ query: { id: ID } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: [{ message: "boom" }], success: false })
  })

  it("500 quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { id: ID } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err", success: false })
  })
})

describe("GET /api/researchPapers/getResearchPaper", () => {
  it("manda o id em variables e devolve o artigo", async () => {
    const node = { _id: ID, title: "Artigo" }
    axios.mockResolvedValue(gqlResponse({ allResearchpaper: { edges: [{ node }] } }))
    const { req, res } = createMocks({ query: { id: ID } })

    await getResearchPaper(req, res)

    expect(axios.mock.calls[0][0].data.variables).toEqual({ id: ID })
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ resource: cleanGraphQLResponse(node), success: true })
  })

  it("404 quando não encontra", async () => {
    axios.mockResolvedValue(gqlResponse({ allResearchpaper: { edges: [] } }))
    const { req, res } = createMocks({ query: { id: ID } })

    await getResearchPaper(req, res)

    expect(res.statusCode).toBe(404)
  })

  it("500 quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { id: ID } })

    await getResearchPaper(req, res)

    expect(res.statusCode).toBe(500)
  })
})

describe("GET /api/areas/*", () => {
  const edges = [{ node: { slug: "br", namePt: "Brasil" } }]

  it("getArea manda o slug em variables", async () => {
    axios.mockResolvedValue(gqlResponse({ allArea: { edges } }))
    const { req, res } = createMocks({ query: { slug: 'br"x', locale: "pt" } })

    await getArea(req, res)

    const { query, variables } = axios.mock.calls[0][0].data
    expect(variables).toEqual({ slug: 'br"x' })
    expect(query).not.toContain('br"x')
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ resource: edges, success: true })
  })

  it.each([
    ["getAreas", getAreas],
    ["getCountries", getCountries],
  ])("%s usa o idioma pedido", async (_, handler) => {
    axios.mockResolvedValue(gqlResponse({ allArea: { edges } }))
    const { req, res } = createMocks({ query: { locale: "es" } })

    await handler(req, res)

    expect(axios.mock.calls[0][0].data.query).toContain("nameEs")
    expect(res.body).toEqual({ resource: edges, success: true })
  })

  it.each([
    ["getArea", getArea],
    ["getAreas", getAreas],
    ["getCountries", getCountries],
  ])("%s responde 500, sem lançar TypeError, quando a requisição falha", async (_, handler) => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { slug: "br", locale: "pt" } })

    await handler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "err", success: false })
  })
})

describe("GET /api/themes/getAllThemes", () => {
  it("devolve os temas no idioma pedido", async () => {
    const edges = [{ node: { slug: "saude", nameEn: "Health" } }]
    axios.mockResolvedValue(gqlResponse({ allTheme: { edges } }))
    const { req, res } = createMocks({ query: { locale: "en" } })

    await getAllThemes(req, res)

    expect(axios.mock.calls[0][0].data.query).toContain("nameEn")
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ resource: cleanGraphQLResponse(edges), success: true })
  })

  it("500 quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: { locale: "en" } })

    await getAllThemes(req, res)

    expect(res.statusCode).toBe(500)
  })
})

describe("GET /api/team/getAllTeams", () => {
  it("devolve as equipes", async () => {
    const edges = [{ node: { slug: "dados" } }]
    axios.mockResolvedValue(gqlResponse({ allTeam: { edges } }))
    const { req, res } = createMocks({ query: { locale: "pt" } })

    await getAllTeams(req, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ resource: edges, success: true })
  })

  it("500 quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))
    const { req, res } = createMocks({ query: {} })

    await getAllTeams(req, res)

    expect(res.statusCode).toBe(500)
  })
})

describe("GET /api/team/getAllPeople", () => {
  beforeEach(() => {
    vi.stubEnv("BACKEND_AUTH_EMAIL", "admin@x.org")
    vi.stubEnv("BACKEND_AUTH_PASSWORD", "senha")
  })

  it("autentica com a conta de serviço e devolve as pessoas", async () => {
    const edges = [{ node: { firstName: "Ana" } }]
    axios
      .mockResolvedValueOnce(gqlResponse({ authToken: { token: "admin-tok" } }))
      .mockResolvedValueOnce(gqlResponse({ allAccount: { edges } }))
    const { req, res } = createMocks({ query: { locale: "en" } })

    await getAllPeople(req, res)

    expect(axios.mock.calls[0][0].data.variables).toEqual({ email: "admin@x.org", password: "senha" })
    expect(axios.mock.calls[1][0].headers).toEqual({ Authorization: "Bearer admin-tok" })
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual(edges)
  })

  it("500 quando a autenticação falha", async () => {
    axios.mockResolvedValueOnce(gqlErrors([{ message: "Please enter valid credentials" }]))
    const { req, res } = createMocks({ query: {} })

    await getAllPeople(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ errors: "Please enter valid credentials" })
  })

  it("500 quando a busca falha por rede, sem quebrar no catch", async () => {
    axios
      .mockResolvedValueOnce(gqlResponse({ authToken: { token: "admin-tok" } }))
      .mockRejectedValueOnce(new Error("network"))
    const { req, res } = createMocks({ query: {} })

    await getAllPeople(req, res)

    expect(res.statusCode).toBe(500)
  })
})

describe("getDataset", () => {
  it("devolve null sem chamar o backend quando o id não é UUID", async () => {
    expect(await getDataset("abc")).toBeNull()
    expect(axios).not.toHaveBeenCalled()
  })

  it("manda o id em variables e devolve o dataset", async () => {
    axios.mockResolvedValue(gqlResponse({ allDataset: { edges: [{ node: { _id: ID } }] } }))

    const dataset = await getDataset(ID, "es")

    const { query, variables } = axios.mock.calls[0][0].data
    expect(variables).toEqual({ id: ID })
    expect(query).toContain("nameEs")
    expect(dataset).toEqual({ _id: ID })
  })

  it("devolve null quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))

    expect(await getDataset(ID)).toBeNull()
  })
})

describe("getListDatasets", () => {
  const dataset = (_id, pageViews, slug = "published") => ({ _id, pageViews, status: slug && { slug } })

  const mockDatasets = (nodes) => {
    axios.mockImplementation(async ({ data }) => {
      const { first, offset } = data.variables
      return gqlResponse({
        allDataset: {
          totalCount: nodes.length,
          edges: nodes.slice(offset, offset + first).map((node) => ({ node })),
        },
      })
    })
  }

  it("ordena do mais para o menos acessado", async () => {
    mockDatasets([dataset("a", 5), dataset("b", 50), dataset("c", 20)])

    expect(await getListDatasets()).toEqual(["b", "c", "a"])
    expect(axios.mock.calls[0][0].data.query).toContain("pageViews_Gte: 1")
  })

  it("ignora datasets em revisão ou excluídos", async () => {
    mockDatasets([
      dataset("a", 1),
      dataset("b", 90, "under_review"),
      dataset("c", 80, "excluded"),
      dataset("d", 2, null),
    ])

    expect(await getListDatasets()).toEqual(["d", "a"])
  })

  it("devolve só os 100 mais acessados, buscando todas as páginas antes de ordenar", async () => {
    mockDatasets(Array.from({ length: 250 }, (_, i) => dataset(`d${i}`, i + 1)))

    const result = await getListDatasets()

    expect(result).toHaveLength(100)
    expect(result[0]).toBe("d249")
    expect(result[99]).toBe("d150")
    expect(axios.mock.calls.map(([config]) => config.data.variables)).toEqual([
      { first: 100, offset: 0 },
      { first: 100, offset: 100 },
      { first: 100, offset: 200 },
    ])
  })

  it("devolve lista vazia quando nenhum dataset tem acesso registrado", async () => {
    mockDatasets([])

    expect(await getListDatasets()).toEqual([])
  })

  it("devolve lista vazia e registra o erro quando o backend responde com errors", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "limit" }]))

    expect(await getListDatasets()).toEqual([])
    expect(console.error).toHaveBeenCalled()
  })

  it("devolve lista vazia quando a requisição falha", async () => {
    axios.mockRejectedValue(new Error("network"))

    expect(await getListDatasets()).toEqual([])
  })
})

describe("getInvitedResearchers", () => {
  const researcher = (overrides) => ({
    _id: "1",
    slug: "ana",
    name: "Ana",
    picture: null,
    position: "Pesquisadora",
    positionEn: "Researcher",
    description: "Descrição",
    descriptionEn: null,
    status: { slug: "published" },
    isInvitedResearcher: true,
    isInvitedResearcherAlumni: false,
    affiliations: { edges: [{ node: { name: "USP", nameEn: "University of São Paulo" } }] },
    invitedResearcherTerms: { edges: [{ node: { cohort: "2025" } }, { node: { cohort: "2024" } }] },
    themes: { edges: [{ node: { slug: "saude", name: "Saúde", nameEn: "Health" } }] },
    ...overrides,
  })

  it("separa atuais e ex-pesquisadores, esconde os ocultos e usa o idioma com fallback", async () => {
    axios.mockResolvedValue(gqlResponse({
      allResearcher: {
        edges: [
          { node: researcher() },
          { node: researcher({ _id: "2", isInvitedResearcher: false, isInvitedResearcherAlumni: true }) },
          { node: researcher({ _id: "3", status: { slug: "under_review" } }) },
        ],
      },
    }))

    const { current, alumni } = await getInvitedResearchersByStatus("en")

    expect(current.map((r) => r.id)).toEqual(["1"])
    expect(alumni.map((r) => r.id)).toEqual(["2"])
    expect(current[0]).toMatchObject({
      position: "Researcher",
      description: "Descrição",
      affiliations: ["University of São Paulo"],
      cohorts: ["2024", "2025"],
      themes: [{ slug: "saude", name: "Health" }],
    })
  })

  it("a rota responde 500 com a mensagem do GraphQL", async () => {
    axios.mockResolvedValue(gqlErrors([{ message: "boom" }]))
    const { req, res } = createMocks({ query: { locale: "pt" } })

    await invitedResearchersHandler(req, res)

    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: "boom", success: false })
  })
})
