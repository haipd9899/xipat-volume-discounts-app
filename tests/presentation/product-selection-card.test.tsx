import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PolarisTestProvider } from "./test-utils";
import {
  ProductSelectionCard,
  type SelectedProduct,
  type SelectedCollection,
} from "@presentation/components/discount-form/ProductSelectionCard";

const defaultProps = {
  appliesTo: "ALL" as const,
  onAppliesToChange: vi.fn(),
  selectedProducts: [] as SelectedProduct[],
  selectedCollections: [] as SelectedCollection[],
  onProductsChange: vi.fn(),
  onCollectionsChange: vi.fn(),
};

describe("ProductSelectionCard", () => {
  it("renders heading and 3 choice options", () => {
    render(
      <PolarisTestProvider>
        <ProductSelectionCard {...defaultProps} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Applies to")).toBeInTheDocument();
    expect(screen.getByLabelText("All products")).toBeInTheDocument();
    expect(screen.getByLabelText("Specific products")).toBeInTheDocument();
    expect(screen.getByLabelText("Specific collections")).toBeInTheDocument();
  });

  it("shows ALL message when All products selected", () => {
    render(
      <PolarisTestProvider>
        <ProductSelectionCard {...defaultProps} appliesTo="ALL" />
      </PolarisTestProvider>,
    );

    expect(screen.getByText(/all products in your store/i)).toBeInTheDocument();
  });

  it("shows Browse products button when PRODUCTS selected", () => {
    render(
      <PolarisTestProvider>
        <ProductSelectionCard {...defaultProps} appliesTo="PRODUCTS" />
      </PolarisTestProvider>,
    );

    expect(screen.getByRole("button", { name: /Browse products/i })).toBeInTheDocument();
    expect(screen.getByText("No products selected")).toBeInTheDocument();
  });

  it("shows Browse collections button when COLLECTIONS selected", () => {
    render(
      <PolarisTestProvider>
        <ProductSelectionCard {...defaultProps} appliesTo="COLLECTIONS" />
      </PolarisTestProvider>,
    );

    expect(screen.getByRole("button", { name: /Browse collections/i })).toBeInTheDocument();
    expect(screen.getByText("No collections selected")).toBeInTheDocument();
  });

  it("renders selected products list", () => {
    const products: SelectedProduct[] = [
      { id: "p1", title: "T-Shirt" },
      { id: "p2", title: "Hoodie" },
    ];

    render(
      <PolarisTestProvider>
        <ProductSelectionCard
          {...defaultProps}
          appliesTo="PRODUCTS"
          selectedProducts={products}
        />
      </PolarisTestProvider>,
    );

    expect(screen.getAllByText("T-Shirt").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Hoodie").length).toBeGreaterThanOrEqual(1);
  });

  it("renders selected collections list", () => {
    const collections: SelectedCollection[] = [
      { id: "c1", title: "Summer Collection" },
    ];

    render(
      <PolarisTestProvider>
        <ProductSelectionCard
          {...defaultProps}
          appliesTo="COLLECTIONS"
          selectedCollections={collections}
        />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Summer Collection")).toBeInTheDocument();
  });

  it("displays error message", () => {
    render(
      <PolarisTestProvider>
        <ProductSelectionCard
          {...defaultProps}
          appliesTo="PRODUCTS"
          error="Select at least one product"
        />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Select at least one product")).toBeInTheDocument();
  });
});
