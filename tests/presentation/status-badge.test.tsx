import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PolarisTestProvider } from "./test-utils";
import { StatusBadge } from "@presentation/components/common/StatusBadge";

describe("StatusBadge", () => {
  it("renders Active badge", () => {
    render(
      <PolarisTestProvider>
        <StatusBadge status="ACTIVE" />
      </PolarisTestProvider>,
    );
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("renders Draft badge", () => {
    render(
      <PolarisTestProvider>
        <StatusBadge status="DRAFT" />
      </PolarisTestProvider>,
    );
    expect(screen.getByText("Draft")).toBeInTheDocument();
  });

  it("renders Scheduled badge", () => {
    render(
      <PolarisTestProvider>
        <StatusBadge status="SCHEDULED" />
      </PolarisTestProvider>,
    );
    expect(screen.getByText("Scheduled")).toBeInTheDocument();
  });

  it("renders Expired badge", () => {
    render(
      <PolarisTestProvider>
        <StatusBadge status="EXPIRED" />
      </PolarisTestProvider>,
    );
    expect(screen.getByText("Expired")).toBeInTheDocument();
  });

  it("renders unknown status as-is", () => {
    render(
      <PolarisTestProvider>
        <StatusBadge status="UNKNOWN" />
      </PolarisTestProvider>,
    );
    expect(screen.getByText("UNKNOWN")).toBeInTheDocument();
  });
});
