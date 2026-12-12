import { NotebookPen, Plus } from "lucide-react";
import { useState } from "react";
import { ActivityFormDrawer } from "@/features/activities/ActivityFormDrawer";
import { DealFormDrawer } from "@/features/deals/DealFormDrawer";
import { formatLongDate } from "@/shared/lib/dates";
import { PageHeader } from "@/shared/layout/PageHeader";
import { Button } from "@/shared/ui/Button";
import { Money } from "@/shared/ui/Money";
import { useDashboard } from "./api";
import { Funnel } from "./charts/Funnel";
import { PipelineByStage } from "./charts/PipelineByStage";
import { RevenueLine } from "./charts/RevenueLine";
import { StatTile } from "./charts/StatTile";
import { WonLostBars } from "./charts/WonLostBars";
import { FollowUps } from "./FollowUps";
import { RecentActivity } from "./RecentActivity";

export function DashboardPage() {
  const dashboard = useDashboard();
  const [open, setOpen] = useState<"activity" | "deal" | null>(null);
  const data = dashboard.data;

  return (
    <>
      <PageHeader
        title="Dashboard"
        sub={formatLongDate(new Date())}
        actions={
          <>
            <Button
              variant="ghost"
              icon={<NotebookPen size={16} />}
              onClick={() => setOpen("activity")}
            >
              Log activity
            </Button>
            <Button icon={<Plus size={16} />} onClick={() => setOpen("deal")}>
              Add deal
            </Button>
          </>
        }
      />
      {dashboard.isError ? <p className="form-error">{dashboard.error.message}</p> : null}
      {data ? (
        <>
          <div className="tiles">
            <StatTile
              label="Open pipeline"
              value={<Money value={data.tiles.open_value} />}
              detail={
                <>
                  {data.tiles.open_deals} open deals,{" "}
                  <span className="late-text">{data.tiles.late_deals} late</span>
                </>
              }
            />
            <StatTile
              label="Expected revenue"
              value={<Money value={data.tiles.expected_revenue} />}
              detail="Value times probability of close"
            />
            <StatTile
              label="Revenue won"
              value={<Money value={data.tiles.revenue_won} />}
              detail={
                <>
                  <span className="up-text">
                    +<Money value={data.tiles.revenue_won_this_month} />
                  </span>{" "}
                  this month
                </>
              }
            />
            <StatTile
              label="Deals won"
              value={<span className="mono">{data.tiles.deals_won}</span>}
              detail={
                data.tiles.win_rate === null ? (
                  "No closed deals yet"
                ) : (
                  <>
                    Win rate <span className="up-text">{data.tiles.win_rate}%</span> of closed deals
                  </>
                )
              }
            />
          </div>
          <div className="dash-row wide-left">
            <RevenueLine months={data.months} />
            <WonLostBars months={data.months} />
          </div>
          <div className="dash-row">
            <PipelineByStage stages={data.pipeline_by_stage} />
            <Funnel funnel={data.funnel} />
          </div>
          <div className="dash-row">
            <FollowUps followUps={data.follow_ups} />
            <RecentActivity entries={data.recent_activity} />
          </div>
        </>
      ) : null}
      {open === "activity" ? <ActivityFormDrawer onClose={() => setOpen(null)} /> : null}
      {open === "deal" ? <DealFormDrawer onClose={() => setOpen(null)} /> : null}
    </>
  );
}
