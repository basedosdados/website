import axios from "axios";
import { localeSuffix } from '../../../lib/graphqlLocale';
import { validate as isUuid } from "uuid";

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/graphql`;

export default async function getDataset(id, locale = 'pt') {
  if (!id || !isUuid(id)) {
    return null;
  }

  try {
    const res = await axios({
      url: API_URL,
      method: "POST",
      data: {
        query: `
        query GetDataset($id: ID!) {
          allDataset (id: $id) {
            edges {
              node {
                _id
                slug
                usageGuide
                name
                name${localeSuffix(locale)}
                description
                description${localeSuffix(locale)}
                temporalCoverage
                status {
                  slug
                }
                themes {
                  edges {
                    node {
                      _id
                      name
                      name${localeSuffix(locale)}
                    }
                  }
                }
                tags {
                  edges {
                    node {
                      _id
                      name
                      name${localeSuffix(locale)}
                    }
                  }
                }
                organizations {
                  edges {
                    node {
                      _id
                      slug
                      name
                      name${localeSuffix(locale)}
                      website
                      picture
                    }
                  }
                }
                informationRequests {
                  edges {
                    node {
                      _id
                      number
                      order
                      status {
                        _id
                        slug
                        name
                        name${localeSuffix(locale)}
                      }
                    }
                  }
                }
                rawDataSources {
                  edges {
                    node {
                      _id
                      name
                      name${localeSuffix(locale)}
                      order
                      status {
                        _id
                        slug
                        name
                        name${localeSuffix(locale)}
                      }
                    }
                  }
                }
                researchPapers {
                  edges {
                    node {
                      _id
                      title
                      year
                    }
                  }
                }
                tables {
                  edges {
                    node {
                      _id
                      name
                      name${localeSuffix(locale)}
                      slug
                      isClosed
                      fullTemporalCoverage
                      order
                      status {
                        _id
                        slug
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
    });
    const data = res?.data?.data?.allDataset?.edges[0]?.node;
    return data;
  } catch (error) {
    console.error(error);
    return null;
  }
}
