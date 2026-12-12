import type { Dashboard } from "@/shared/api/types";
import { stageOf } from "@/shared/lib/stages";
import { Panel } from "@/shared/layout/Panel";
import { Money } from "@/shared/ui/Money";
import { funnelRows } from "../charts";
import { ChartEmpty } from "./ChartTip";

/** The value reaching each stage, New to Won, as narrowing bars. */
export function Funnel({ funnel }: { funnel: Dashboard["funnel"] }) {
  const { empty, rows } = funnelRows(funnel);
  return (
    <Panel title="Sales funnel" aside="Value reaching each stage, last 12 months">
      {empty ? (
        <ChartEmpty>No deals created in the last 12 months yet.</ChartEmpty>
      ) : (
        <ol className="funnel">
          {rows.map((row) => {
            const stage = stageOf(row.stage);
            return (
              <li key={row.stage}>
                <div
                  className="funnel-bar"
                  style={{ width: `${row.width}%`, background: stage.fill, color: stage.ink }}
                >
                  <span>
                    {row.name} · <span className="mono">{row.deals}</span>
                  </span>
                  <Money value={row.value} short />
                </div>
                {row.movedOn !== null ? (
                  <div className="funnel-step">{row.movedOn}% of value moved on</div>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
