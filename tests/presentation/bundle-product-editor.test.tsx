import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PolarisTestProvider } from "./test-utils";
import {
  BundleProductEditor,
  type BundleProductFormData,
} from "@presentation/components/discount-form/BundleProductEditor";

const SAMPLE_PRODUCTS: BundleProductFormData[] = [
  { productId: "p1", title: "T-Shirt", quantity: "1" },
  { productId: "p2", title: "Hoodie", quantity: "2" },
];

describe("BundleProductEditor", () => {
  it("renders heading and browse button", () => {
    render(
      <PolarisTestProvider>
        <BundleProductEditor products={[]} onChange={() => {}} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Bundle Products")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Browse products/i })).toBeInTheDocument();
  });

  it("renders empty state when no products", () => {
    render(
      <PolarisTestProvider>
        <BundleProductEditor products={[]} onChange={() => {}} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText(/Add at least 2 products/i)).toBeInTheDocument();
  });

  it("renders product list when products exist", () => {
    render(
      <PolarisTestProvider>
        <BundleProductEditor products={SAMPLE_PRODUCTS} onChange={() => {}} />
      </PolarisTestProvider>,
    );

    // Products should appear (might be duplicated by Polaris accessibility elements)
    expect(screen.getAllByText("T-Shirt").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Hoodie").length).toBeGreaterThanOrEqual(1);
  });

  it("shows validation message when only 1 product", () => {
    render(
      <PolarisTestProvider>
        <BundleProductEditor
          products={[SAMPLE_PRODUCTS[0]]}
          onChange={() => {}}
        />
      </PolarisTestProvider>,
    );

    expect(screen.getByText(/at least 2 products/i)).toBeInTheDocument();
  });

  it("does not show validation message with 2+ products", () => {
    render(
      <PolarisTestProvider>
        <BundleProductEditor products={SAMPLE_PRODUCTS} onChange={() => {}} />
      </PolarisTestProvider>,
    );

    expect(screen.queryByText(/A bundle requires at least 2 products/i)).not.toBeInTheDocument();
  });
});
