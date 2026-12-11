"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { DomainStatsTable, IPStatsTable } from "@/components/features/stats/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TimeRange } from "@/lib/api";
import type { PageSize } from "@/lib/stats-utils";
import type { DomainStats, IPStats } from "@neko-master/shared";

interface TrafficDetailTabsProps {
  domains: DomainStats[];
  ips: IPStats[];
  loading: boolean;
  activeBackendId?: number;
  timeRange?: TimeRange;
  ruleName?: string;
  sourceIP?: string;
  sourceChain?: string;
}

export function TrafficDetailTabs({ domains, ips, ruleName, sourceChain, ...query }: TrafficDetailTabsProps) {
  const t = useTranslations("domains");
  const analysis = useTranslations("analysis");
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const shared = {
    ...query,
    pageSize,
    onPageSizeChange: setPageSize,
    richExpand: true,
    ruleName,
    contextKey: ruleName,
    sourceChain,
    showProxyColumn: !sourceChain,
    showProxyTrafficInExpand: !sourceChain,
  };

  return (
    <Tabs defaultValue="domains" className="w-full">
      <TabsList aria-label={analysis("details")} className="glass">
        <TabsTrigger value="domains">{t("domainList")}</TabsTrigger>
        <TabsTrigger value="ips">{t("ipList")}</TabsTrigger>
      </TabsList>
      <TabsContent value="domains" className="mt-4">
        <DomainStatsTable domains={domains} {...shared} />
      </TabsContent>
      <TabsContent value="ips" className="mt-4">
        <IPStatsTable ips={ips} {...shared} />
      </TabsContent>
    </Tabs>
  );
}
