import type { Dashboard } from "@/shared/api/types";
import { stageOf } from "@/shared/lib/stages";
import { Panel } from "@/shared/layout/Panel";
import { Money } from "@/shared/ui/Money";
import { pipelineRows } from "../charts";
import { ChartEmpty } from "./ChartTip";

const Legend = () => (
  <span className="legend">
    <span>
      <i style={{ background: "var(--legend-expected)" }} />
      Expected revenue
    </span>
    <span>
      <i style={{ background: "var(--legend-value)" }} />
      Value
    </span>
  </span>
);

/** Pale bar: the stage's value. Solid bar inside it: its expected revenue. */
export function PipelineByStage({ stages }: { stages: Dashboard["pipeline_by_stage"] }) {
  const { empty, rows } = pipelineRows(stages);
  return (
    <Panel title="Open pipeline by stage" aside={<Legend />}>
      {empty ? (
        <ChartEmpty>No open deals right now.</ChartEmpty>
      ) : (
        <ul className="stage-bars">
          {rows.map((row) => {
            const stage = stageOf(row.stage);
            return (
              <li key={row.stage}>
                <span className="stage-bar-name">
                  {row.name} <small className="muted">{row.count}</small>
                </span>
                <span className="stage-bar-track" aria-hidden="true">
                  <span
                    className="stage-bar-value"
                    style={{ width: `${row.valueWidth}%`, background: stage.fill }}
                  />
                  <span
                    className="stage-bar-expected"
                    style={{ width: `${row.expectedWidth}%`, background: stage.fill }}
                  />
                </span>
                <span className="stage-bar-figures">
                  <Money value={row.expected} className="strong" />
                  <span className="muted">
                    of <Money value={row.value} />
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
