"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BarChart3 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Favicon } from "@/components/common/favicon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InsightChartSkeleton } from "@/components/ui/insight-skeleton";
import { COLORS } from "@/lib/stats-utils";
import { cn, formatBytes, formatNumber } from "@/lib/utils";
import type { DomainStats } from "@neko-master/shared";

interface DomainTrafficChartProps {
  domains: DomainStats[];
  loading: boolean;
  emptyHint: string;
  selection?: ReactNode;
  expandOnWide?: boolean;
  showAxis?: boolean;
}

export function DomainTrafficChart({
  domains,
  loading,
  emptyHint,
  selection,
  expandOnWide = false,
  showAxis = false,
}: DomainTrafficChartProps) {
  const t = useTranslations("domains");
  const stats = useTranslations("stats");
  const cardRef = useRef<HTMLDivElement>(null);
  const [wideCard, setWideCard] = useState(false);
  const [showLabels, setShowLabels] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 640px)");
    const update = () => setShowLabels(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const card = cardRef.current;
    if (!expandOnWide || !card) return;
    const observer = new ResizeObserver(([entry]) =>
      setWideCard(entry.contentRect.width >= 500)
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, [expandOnWide]);

  const chartData = useMemo(() => {
    const maxNameLength = wideCard ? 35 : 25;
    return domains
      .map((domain) => ({ ...domain, total: domain.totalDownload + domain.totalUpload }))
      .sort((a, b) => b.total - a.total)
      .slice(0, wideCard ? 15 : 10)
      .map((domain) => ({
        ...domain,
        name: domain.domain.length > maxNameLength
          ? domain.domain.slice(0, maxNameLength - 3) + "..."
          : domain.domain,
      }));
  }, [domains, wideCard]);

  return (
    <Card ref={cardRef} className="min-w-0 md:col-span-2 xl:col-span-5">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            <BarChart3 className="size-4 shrink-0" />
            {t("title")}
          </CardTitle>
          {selection}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {loading ? (
          <InsightChartSkeleton />
        ) : chartData.length === 0 ? (
          <div className="flex h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-card/30 px-4 py-5 text-center">
            <BarChart3 className="mb-2 size-5 text-muted-foreground/70" />
            <p className="text-sm font-medium text-muted-foreground">{t("noData")}</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground/80">{emptyHint}</p>
          </div>
        ) : (
          <div className={cn("h-[280px] w-full min-w-0", wideCard && "h-[360px]")}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: showLabels ? 70 : 10, left: 0, bottom: 5 }}>
                {showAxis && <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />}
                <XAxis type="number" hide={!showAxis} tickFormatter={(value) => formatBytes(value, 0)} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={showLabels ? 120 : 100} tick={{ fontSize: 11, fill: "currentColor" }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(128, 128, 128, 0.1)" }}
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as (typeof chartData)[number] | undefined;
                    if (!active || !row) return null;
                    return (
                      <div className="min-w-[160px] max-w-[85vw] space-y-2 rounded-lg border border-border bg-background p-3 text-xs shadow-lg">
                        <div className="flex items-center gap-2 border-b border-border/50 pb-2 text-sm font-medium">
                          <Favicon domain={row.domain} size="sm" />
                          <span className="truncate" title={row.domain}>{row.domain}</span>
                        </div>
                        <div className="flex justify-between gap-3"><span>{stats("total")}</span><strong>{formatBytes(row.total)}</strong></div>
                        <div className="flex justify-between gap-3"><span>{stats("download")}</span><span>{formatBytes(row.totalDownload)}</span></div>
                        <div className="flex justify-between gap-3"><span>{stats("upload")}</span><span>{formatBytes(row.totalUpload)}</span></div>
                        <div className="flex justify-between gap-3"><span>{stats("totalConnections")}</span><span>{formatNumber(row.totalConnections)}</span></div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="total" radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={false}>
                  {chartData.map((row, index) => (
                    <Cell key={row.domain} fill={COLORS[index % COLORS.length]} />
                  ))}
                  {showLabels && (
                    <LabelList dataKey="total" position="right" fill="currentColor" fontSize={11} formatter={(value) => formatBytes(Number(value), 0)} />
                  )}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
