import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardMonth } from "@/shared/api/types";
import { Panel } from "@/shared/layout/Panel";
import { wonLostSeries } from "../charts";
import { ChartEmpty, ChartTip } from "./ChartTip";

const WON = "var(--green)";
const LOST = "var(--raspberry)";
const AXIS = { fontSize: 11, fill: "var(--chart-axis)" };

type Point = ReturnType<typeof wonLostSeries>["points"][number];

const Legend = () => (
  <span className="legend">
    <span>
      <i style={{ background: WON }} />
      Won
    </span>
    <span>
      <i style={{ background: LOST }} />
      Lost
    </span>
  </span>
);

export function WonLostBars({ months }: { months: DashboardMonth[] }) {
  const { empty, points } = wonLostSeries(months);
  return (
    <Panel title="Deals won and lost" aside={<Legend />} className="chart-panel">
      {empty ? <ChartEmpty>No deals closed in the last 12 months yet.</ChartEmpty> : null}
      <div className="chart-box" aria-hidden={empty}>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart
            data={points}
            margin={{ top: 12, right: 4, bottom: 0, left: -20 }}
            barCategoryGap="22%"
          >
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="label" interval={0} tickLine={false} axisLine={false} tick={AXIS} />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ ...AXIS, fontFamily: "var(--mono)" }}
            />
            <Tooltip
              cursor={{ fill: "var(--chart-cursor-fill)" }}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as Point | undefined;
                if (!active || !point) return null;
                return (
                  <ChartTip
                    title={point.title}
                    rows={[
                      { label: "Won", value: point.won, colour: WON },
                      { label: "Lost", value: point.lost, colour: LOST },
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="won" stackId="closed" fill={WON} isAnimationActive={false} />
            <Bar
              dataKey="lost"
              stackId="closed"
              fill={LOST}
              radius={[5, 5, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
