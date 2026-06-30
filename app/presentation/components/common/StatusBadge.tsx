import { Badge } from "@shopify/polaris";

const STATUS_MAP: Record<
  string,
  { tone: "success" | "warning" | "critical" | "info"; label: string }
> = {
  ACTIVE: { tone: "success", label: "Active" },
  DRAFT: { tone: "info", label: "Draft" },
  SCHEDULED: { tone: "warning", label: "Scheduled" },
  EXPIRED: { tone: "critical", label: "Expired" },
};

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_MAP[status] ?? { tone: "info" as const, label: status };
  return <Badge tone={config.tone}>{config.label}</Badge>;
}
