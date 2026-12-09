import axios from "axios";
import { cleanGraphQLResponse } from "../../../utils";
import { localeSuffix } from '../../../lib/graphqlLocale';
import { validate as isUuid } from "uuid";

const API_URL= `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`

async function getTable(id, locale='pt') {
  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      data: {
        query: `
        query GetTable($id: ID!) {
          allTable (id: $id) {
            edges {
              node {
                _id
                slug
                name
                name${localeSuffix(locale)}
                description
                description${localeSuffix(locale)}
                isClosed
                dataset {
                  _id
                  slug
                  organizations {
                    edges {
                      node {
                        _id
                        slug
                        name
                        name${localeSuffix(locale)}
                      }
                    }
                  }
                }
                cloudTables{
                  edges{
                    node{
                      gcpTableId
                      gcpDatasetId
                      gcpProjectId
                    }
                  }
                }
                version
                status {
                  _id
                  slug
                }
                isDeprecated
                temporalCoverage
                fullTemporalCoverage
                spatialCoverageName${localeSuffix(locale)}
                rawDataSource {
                  edges {
                    node {
                      _id
                      name
                      name${localeSuffix(locale)}
                      dataset {
                        _id
                      }
                      polls {
                        edges {
                          node {
                            _id
                            latest
                          }
                        }
                      }
                      updates {
                        edges {
                          node {
                            _id
                            latest
                            frequency
                            entity {
                              _id
                              slug
                            }
                          }
                        }
                      }
                    }
                  }
                }
                updates {
                  edges {
                    node {
                      _id
                      frequency
                      lag
                      latest
                      entity {
                        _id
                        slug
                      }
                    }
                  }
                }
                isDirectory
                auxiliaryFilesUrl
                uncompressedFileSize
                numberRows
                partitions
                publishedByInfo
                dataCleanedByInfo
                observationLevels {
                  edges {
                    node {
                      _id
                      order
                      columns {
                        edges {
                          node {
                            _id
                            name
                            name${localeSuffix(locale)}
                          }
                        }
                      }
                      entity {
                        _id
                        name
                        name${localeSuffix(locale)}
                      }
                    }
                  }
                }
              }
            }
          }
        }
        `,
        variables: { id }
      }
    })
    const data = res.data
    return data
  } catch (error) {
    console.error(error)
    return "err"
  }
}

export default async function handler(req, res) {
  const { id, locale } = req.query;

  if (!id || !isUuid(id)) {
    return res.status(400).json({ error: "Invalid or missing ID in Table", success: false });
  }

  const result = await getTable(id, locale);

  if(result.errors) return res.status(500).json({error: result.errors, success: false})
  if(result === "err") return res.status(500).json({error: "err", success: false})

  return res.status(200).json({resource: cleanGraphQLResponse(result?.data?.allTable?.edges[0]?.node), success: true})
}