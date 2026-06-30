import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PolarisTestProvider } from "./test-utils";
import {
  BuyGetSelectionCard,
  type SelectedItem,
} from "@presentation/components/discount-form/BuyGetSelectionCard";

const defaultProps = {
  label: "Customer buys",
  description: "Set the products customers must buy",
  selectionType: "PRODUCTS" as const,
  onSelectionTypeChange: vi.fn(),
  selectedItems: [] as SelectedItem[],
  onItemsChange: vi.fn(),
  quantity: "2",
  onQuantityChange: vi.fn(),
};

describe("BuyGetSelectionCard", () => {
  it("renders label and description", () => {
    render(
      <PolarisTestProvider>
        <BuyGetSelectionCard {...defaultProps} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Customer buys")).toBeInTheDocument();
    expect(screen.getByText("Set the products customers must buy")).toBeInTheDocument();
  });

  it("renders quantity field", () => {
    render(
      <PolarisTestProvider>
        <BuyGetSelectionCard {...defaultProps} />
      </PolarisTestProvider>,
    );

    expect(screen.getByLabelText("Quantity")).toBeInTheDocument();
  });

  it("renders Browse products button for PRODUCTS type", () => {
    render(
      <PolarisTestProvider>
        <BuyGetSelectionCard {...defaultProps} selectionType="PRODUCTS" />
      </PolarisTestProvider>,
    );

    expect(screen.getByRole("button", { name: /Browse products/i })).toBeInTheDocument();
  });

  it("renders Browse collections button for COLLECTIONS type", () => {
    render(
      <PolarisTestProvider>
        <BuyGetSelectionCard {...defaultProps} selectionType="COLLECTIONS" />
      </PolarisTestProvider>,
    );

    expect(screen.getByRole("button", { name: /Browse collections/i })).toBeInTheDocument();
  });

  it("renders empty state when no items selected", () => {
    render(
      <PolarisTestProvider>
        <BuyGetSelectionCard {...defaultProps} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("No products selected")).toBeInTheDocument();
  });

  it("renders selected items", () => {
    const items: SelectedItem[] = [
      { id: "p1", title: "Blue T-Shirt" },
      { id: "p2", title: "Red Hoodie" },
    ];

    render(
      <PolarisTestProvider>
        <BuyGetSelectionCard {...defaultProps} selectedItems={items} />
      </PolarisTestProvider>,
    );

    expect(screen.getAllByText("Blue T-Shirt").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Red Hoodie").length).toBeGreaterThanOrEqual(1);
  });

  it("renders selection type choices", () => {
    render(
      <PolarisTestProvider>
        <BuyGetSelectionCard {...defaultProps} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Specific products")).toBeInTheDocument();
    expect(screen.getByText("Specific collections")).toBeInTheDocument();
  });
});
