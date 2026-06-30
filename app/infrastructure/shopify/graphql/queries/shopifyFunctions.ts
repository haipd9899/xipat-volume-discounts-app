export const GET_SHOPIFY_FUNCTIONS = `#graphql
  query GetShopifyFunctions {
    shopifyFunctions(first: 25) {
      nodes {
        id
        apiType
        title
        handle
      }
    }
  }
`;
