import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardMonth } from "@/shared/api/types";
import { formatMoney, formatMoneyShort } from "@/shared/lib/money";
import { Panel } from "@/shared/layout/Panel";
import { revenueSeries } from "../charts";
import { ChartEmpty, ChartTip } from "./ChartTip";

const GREEN = "var(--green)";
const AXIS = { fontSize: 11, fill: "var(--chart-axis)", fontFamily: "var(--mono)" };

type Point = ReturnType<typeof revenueSeries>["points"][number];

export function RevenueLine({ months }: { months: DashboardMonth[] }) {
  const { empty, points } = revenueSeries(months);
  return (
    <Panel title="Revenue won by month" aside="Last 12 months" className="chart-panel">
      {empty ? <ChartEmpty>No deals won in the last 12 months yet.</ChartEmpty> : null}
      <div className="chart-box" aria-hidden={empty}>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={points} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="label"
              interval={0}
              tickLine={false}
              axisLine={false}
              tick={{ ...AXIS, fontFamily: "var(--sans)" }}
            />
            <YAxis
              tickFormatter={(v: number) => formatMoneyShort(v)}
              tickLine={false}
              axisLine={false}
              tick={AXIS}
              width={52}
            />
            <Tooltip
              cursor={{ stroke: "var(--chart-cursor)" }}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as Point | undefined;
                if (!active || !point) return null;
                return (
                  <ChartTip
                    title={point.title}
                    rows={[{ label: "Won", value: formatMoney(point.value) }]}
                  />
                );
              }}
            />
            <Area
              type="linear"
              dataKey="value"
              stroke={GREEN}
              strokeWidth={2.5}
              fill={GREEN}
              fillOpacity={0.12}
              dot={{ r: 3.5, stroke: GREEN, strokeWidth: 2, fill: "var(--panel)" }}
              activeDot={{ r: 5, stroke: GREEN, strokeWidth: 2, fill: "var(--panel)" }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
