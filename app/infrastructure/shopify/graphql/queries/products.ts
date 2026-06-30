export const SEARCH_PRODUCTS = `#graphql
  query searchProducts($query: String!, $first: Int!) {
    products(first: $first, query: $query) {
      edges {
        node {
          id
          title
          handle
          featuredImage {
            url
          }
          variants(first: 10) {
            edges {
              node {
                id
                title
                price
                sku
              }
            }
          }
        }
      }
    }
  }
`;

export const SEARCH_COLLECTIONS = `#graphql
  query searchCollections($query: String!, $first: Int!) {
    collections(first: $first, query: $query) {
      edges {
        node {
          id
          title
          handle
          productsCount
        }
      }
    }
  }
`;

export const GET_PRODUCTS_BY_IDS = `#graphql
  query getProductsByIds($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Product {
        id
        title
        handle
        featuredImage {
          url
        }
        variants(first: 10) {
          edges {
            node {
              id
              title
              price
              sku
            }
          }
        }
      }
    }
  }
`;
