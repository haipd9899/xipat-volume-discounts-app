import "@testing-library/jest-dom/vitest";

// Shopify App Bridge requires window.shopify global
(window as unknown as Record<string, unknown>).shopify = {
  resourcePicker: async () => [],
  toast: { show: () => {} },
  idToken: () => Promise.resolve("mock-token"),
};

// Polaris requires window.matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
