export type TimePreset =
  | "1m"
  | "5m"
  | "15m"
  | "30m"
  | "1h"
  | "24h"
  | "7d"
  | "30d" | "60d" | "90d"
  | "today"
  | "custom";

export type BackendStatus = "healthy" | "unhealthy" | "unknown";

export type TabId =
  | "overview"
  | "domains"
  | "analysis"
  | "health";

export const trafficDimensions = ["rules", "proxies", "devices"] as const;
export type TrafficDimension = (typeof trafficDimensions)[number];
export type DashboardNavigate = (tab: TabId, dimension?: TrafficDimension) => void;
