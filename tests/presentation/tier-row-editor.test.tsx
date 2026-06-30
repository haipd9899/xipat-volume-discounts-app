import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PolarisTestProvider } from "./test-utils";
import {
  TierRowEditor,
  type TierFormData,
} from "@presentation/components/discount-form/TierRowEditor";

const DEFAULT_TIER: TierFormData = {
  minQuantity: "5",
  maxQuantity: "10",
  discountType: "PERCENTAGE",
  discountValue: "15",
};

describe("TierRowEditor", () => {
  it("renders tier fields", () => {
    render(
      <PolarisTestProvider>
        <TierRowEditor tiers={[DEFAULT_TIER]} onChange={() => {}} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Discount Tiers")).toBeInTheDocument();
    expect(screen.getByText("Tier 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Min quantity")).toBeInTheDocument();
    expect(screen.getByLabelText("Max quantity")).toBeInTheDocument();
    expect(screen.getByLabelText("Discount value")).toBeInTheDocument();
  });

  it("renders empty state when no tiers", () => {
    render(
      <PolarisTestProvider>
        <TierRowEditor tiers={[]} onChange={() => {}} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText(/No tiers added yet/)).toBeInTheDocument();
  });

  it("renders multiple tiers", () => {
    const tiers: TierFormData[] = [
      { ...DEFAULT_TIER },
      { minQuantity: "11", maxQuantity: "20", discountType: "PERCENTAGE", discountValue: "25" },
    ];

    render(
      <PolarisTestProvider>
        <TierRowEditor tiers={tiers} onChange={() => {}} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Tier 1")).toBeInTheDocument();
    expect(screen.getByText("Tier 2")).toBeInTheDocument();
  });

  it("calls onChange when Add tier is clicked", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <PolarisTestProvider>
        <TierRowEditor tiers={[DEFAULT_TIER]} onChange={onChange} />
      </PolarisTestProvider>,
    );

    await user.click(screen.getByRole("button", { name: /Add tier/i }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toHaveLength(2);
  });

  it("calls onChange when remove tier is clicked", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const tiers: TierFormData[] = [
      { ...DEFAULT_TIER },
      { minQuantity: "11", maxQuantity: "20", discountType: "PERCENTAGE", discountValue: "25" },
    ];

    render(
      <PolarisTestProvider>
        <TierRowEditor tiers={tiers} onChange={onChange} />
      </PolarisTestProvider>,
    );

    const removeButtons = screen.getAllByLabelText(/Remove tier/i);
    await user.click(removeButtons[0]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toHaveLength(1);
  });

  it("does not show remove button when only one tier", () => {
    render(
      <PolarisTestProvider>
        <TierRowEditor tiers={[DEFAULT_TIER]} onChange={() => {}} />
      </PolarisTestProvider>,
    );

    expect(screen.queryByLabelText(/Remove tier/i)).not.toBeInTheDocument();
  });

  it("displays tier errors", () => {
    const errors = {
      0: { minQuantity: "Min quantity must be at least 1" },
    };

    render(
      <PolarisTestProvider>
        <TierRowEditor tiers={[DEFAULT_TIER]} onChange={() => {}} errors={errors} />
      </PolarisTestProvider>,
    );

    expect(screen.getByText("Min quantity must be at least 1")).toBeInTheDocument();
  });
});
