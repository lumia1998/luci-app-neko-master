"use client";

import { useState, memo } from "react";
import { useTranslations } from "next-intl";
import {
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query";
import { StatsCards, TopDomainsChart } from "@/components/features/stats";
import { OverviewTab } from "@/components/overview";
import { InteractiveProxyStats } from "@/components/features/proxies";
import { InteractiveDeviceStats } from "@/components/features/devices";
import { InteractiveRuleStats } from "@/components/features/rules";
import { HealthContent } from "@/components/features/health";
import { DomainsTable, IPsTable } from "@/components/features/stats/table";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InsightThreePanelSkeleton } from "@/components/ui/insight-skeleton";
import { api, type TimeRange } from "@/lib/api";
import { getDevicesQueryKey } from "@/lib/stats-query-keys";
import { useStableTimeRange } from "@/lib/hooks/use-stable-time-range";
import { useTransferRate } from "@/lib/transfer-rate";
import { trafficDimensions, type BackendStatus, type DashboardNavigate, type TabId, type TimePreset, type TrafficDimension } from "@/lib/types/dashboard";
import type {
  StatsSummary,
  CountryStats,
  DeviceStats,
  ProxyStats,
} from "@neko-master/shared";
import type { PageSize } from "@/lib/stats-utils";

type LiveRate = { download: number | null; upload: number | null };

interface ContentProps {
  liveRate?: LiveRate;
  activeTab: TabId;
  trafficDimension: TrafficDimension;
  onTrafficDimensionChange: (dimension: TrafficDimension) => void;
  data: StatsSummary | null;
  countryData: CountryStats[];
  error: string | null;
  timeRange: TimeRange;
  timePreset: TimePreset;
  autoRefresh: boolean;
  activeBackendId?: number;
  backendStatus: BackendStatus;
  onNavigate?: DashboardNavigate;
  isLoading?: boolean;
  isTransitioning?: boolean;
}

// Overview Content Component
const OverviewContent = memo(function OverviewContent({
  data,
  countryData,
  error,
  timeRange,
  timePreset,
  autoRefresh,
  activeBackendId,
  onNavigate,
  backendStatus,
  isLoading,
  liveRate,
}: {
  liveRate?: LiveRate;
  data: StatsSummary | null;
  countryData: CountryStats[];
  error: string | null;
  timeRange: TimeRange;
  timePreset: TimePreset;
  autoRefresh: boolean;
  activeBackendId?: number;
  onNavigate?: DashboardNavigate;
  backendStatus: BackendStatus;
  isLoading?: boolean;
}) {
  // Live rate only makes sense while the window ends at "now" (issue #93);
  // every preset except "custom" does.
  const stableRange = useStableTimeRange(timeRange, { roundToMinute: true });
  const isLiveWindow = autoRefresh && timePreset !== "custom";
  const rate = useTransferRate(data?.totalDownload, data?.totalUpload, {
    windowKey: `${stableRange?.start ?? ""}|${stableRange?.end ?? ""}`,
    sourceKey: String(activeBackendId ?? ""),
    enabled: isLiveWindow && !!activeBackendId,
  });

  return (
    <div className="space-y-6">
      <StatsCards 
        data={data} 
        error={error} 
        backendStatus={backendStatus} 
        isLoading={isLoading} 
        rate={isLiveWindow ? liveRate ?? rate : undefined}
      />
      <OverviewTab
        domains={data?.topDomains || []}
        proxies={data?.proxyStats || []}
        countries={countryData}
        timeRange={timeRange}
        timePreset={timePreset}
        autoRefresh={autoRefresh}
        activeBackendId={activeBackendId}
        onNavigate={onNavigate}
        backendStatus={backendStatus}
        isLoading={isLoading}
      />
    </div>
  );
});

// Domains Content Component
const DomainsContent = memo(function DomainsContent({
  activeBackendId,
  timeRange,
  autoRefresh,
}: {
  activeBackendId?: number;
  timeRange: TimeRange;
  autoRefresh: boolean;
}) {
  const t = useTranslations("domains");
  const [sharedPageSize, setSharedPageSize] = useState<PageSize>(10);

  return (
    <div className="space-y-6">
      <TopDomainsChart
        activeBackendId={activeBackendId}
        timeRange={timeRange}
      />
      <Tabs defaultValue="domains" className="w-full">
        <TabsList className="glass">
          <TabsTrigger value="domains">{t("domainList")}</TabsTrigger>
          <TabsTrigger value="ips">{t("ipList")}</TabsTrigger>
        </TabsList>
        <TabsContent value="domains" className="overflow-hidden">
          <DomainsTable
            activeBackendId={activeBackendId}
            timeRange={timeRange}
            autoRefresh={autoRefresh}
            pageSize={sharedPageSize}
            onPageSizeChange={setSharedPageSize}
          />
        </TabsContent>
        <TabsContent value="ips" className="overflow-hidden">
          <IPsTable
            activeBackendId={activeBackendId}
            timeRange={timeRange}
            autoRefresh={autoRefresh}
            pageSize={sharedPageSize}
            onPageSizeChange={setSharedPageSize}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
});

// Proxies Content Component
const ProxiesContent = memo(function ProxiesContent({
  data,
  activeBackendId,
  timeRange,
  backendStatus,
  autoRefresh,
}: {
  data?: ProxyStats[];
  activeBackendId?: number;
  timeRange: TimeRange;
  backendStatus: BackendStatus;
  autoRefresh: boolean;
}) {
  return (
    <div className="space-y-6">
      <InteractiveProxyStats
        data={data}
        activeBackendId={activeBackendId}
        timeRange={timeRange}
        backendStatus={backendStatus}
        autoRefresh={autoRefresh}
      />
    </div>
  );
});

// Rules Content Component
const RulesContent = memo(function RulesContent({
  activeBackendId,
  timeRange,
  backendStatus,
  autoRefresh,
}: {
  activeBackendId?: number;
  timeRange: TimeRange;
  backendStatus: BackendStatus;
  autoRefresh: boolean;
}) {
  return (
    <div className="space-y-6">
      <InteractiveRuleStats
        activeBackendId={activeBackendId}
        timeRange={timeRange}
        backendStatus={backendStatus}
        autoRefresh={autoRefresh}
      />
    </div>
  );
});

// Devices Content Component
const DevicesContent = memo(function DevicesContent({
  data,
  activeBackendId,
  timeRange,
  backendStatus,
  autoRefresh,
}: {
  data?: DeviceStats[];
  activeBackendId?: number;
  timeRange: TimeRange;
  backendStatus: BackendStatus;
  autoRefresh: boolean;
}) {
  const stableTimeRange = useStableTimeRange(timeRange, { roundToMinute: true });

  const devicesQuery = useQuery({
    queryKey: getDevicesQueryKey(activeBackendId, 50, stableTimeRange),
    queryFn: () => api.getDevices(activeBackendId, 50, stableTimeRange),
    enabled: !data && !!activeBackendId,
    placeholderData: keepPreviousData,
  });

  const deviceStats: DeviceStats[] = data ?? devicesQuery.data ?? [];
  const loading = !data && devicesQuery.isLoading && !devicesQuery.data;

  if (loading) {
    return (
      <Card>
        <CardContent className="p-5 sm:p-6">
          <InsightThreePanelSkeleton />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <InteractiveDeviceStats
        data={deviceStats}
        activeBackendId={activeBackendId}
        timeRange={timeRange}
        backendStatus={backendStatus}
        autoRefresh={autoRefresh}
      />
    </div>
  );
});

interface TrafficAnalysisContentProps {
  dimension: TrafficDimension;
  onDimensionChange: (dimension: TrafficDimension) => void;
  data: StatsSummary | null;
  activeBackendId?: number;
  timeRange: TimeRange;
  backendStatus: BackendStatus;
  autoRefresh: boolean;
}

function TrafficAnalysisContent({
  dimension,
  onDimensionChange,
  data,
  ...statsProps
}: TrafficAnalysisContentProps) {
  const t = useTranslations("analysis");
  return (
    <Tabs
      value={dimension}
      onValueChange={(value) => onDimensionChange(value as TrafficDimension)}
      activationMode="manual"
      className="gap-4"
    >
      <TabsList aria-label={t("dimensions")} className="glass max-w-full justify-start overflow-x-auto">
        {trafficDimensions.map((item) => (
          <TabsTrigger
            key={item}
            value={item}
            className="relative flex-none aria-selected:after:absolute aria-selected:after:inset-x-2 aria-selected:after:bottom-0 aria-selected:after:border-b-2 aria-selected:after:border-current"
          >
            {t(item)}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="rules">
        <RulesContent {...statsProps} />
      </TabsContent>
      <TabsContent value="proxies">
        <ProxiesContent {...statsProps} data={data?.proxyStats} />
      </TabsContent>
      <TabsContent value="devices">
        <DevicesContent {...statsProps} data={data?.deviceStats} />
      </TabsContent>
    </Tabs>
  );
}

export function Content({
  activeTab,
  trafficDimension,
  onTrafficDimensionChange,
  data,
  countryData,
  error,
  timeRange,
  timePreset,
  autoRefresh,
  activeBackendId,
  backendStatus,
  onNavigate,
  isTransitioning,
  liveRate,
}: ContentProps) {
  const renderContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <OverviewContent
            data={data}
            countryData={countryData}
            error={error}
            timeRange={timeRange}
            timePreset={timePreset}
            autoRefresh={autoRefresh}
            activeBackendId={activeBackendId}
            onNavigate={onNavigate}
            liveRate={liveRate}
            backendStatus={backendStatus}
          />
        );
      case "domains":
        return (
          <DomainsContent
            activeBackendId={activeBackendId}
            timeRange={timeRange}
            autoRefresh={autoRefresh}
          />
        );
      case "analysis":
        return (
          <TrafficAnalysisContent
            dimension={trafficDimension}
            onDimensionChange={onTrafficDimensionChange}
            data={data}
            activeBackendId={activeBackendId}
            timeRange={timeRange}
            backendStatus={backendStatus}
            autoRefresh={autoRefresh}
          />
        );
      case "health":
        return <HealthContent timeRange={timeRange} />;
      default:
        return (
          <OverviewContent
            data={data}
            countryData={countryData}
            error={error}
            timeRange={timeRange}
            timePreset={timePreset}
            autoRefresh={autoRefresh}
            activeBackendId={activeBackendId}
            onNavigate={onNavigate}
            liveRate={liveRate}
            backendStatus={backendStatus}
          />
        );
    }
  };

  return (
    <div>
      {renderContent()}
    </div>
  );
}
