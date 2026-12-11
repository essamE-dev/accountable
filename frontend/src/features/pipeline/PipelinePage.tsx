import { Plus, X } from "lucide-react";
import { useState } from "react";
import { DealFormDrawer } from "@/features/deals/DealFormDrawer";
import { useDealList } from "@/shared/api/lists";
import { PageHeader } from "@/shared/layout/PageHeader";
import type { StageKey } from "@/shared/lib/stages";
import { Button } from "@/shared/ui/Button";
import { useMoveDeal } from "./api";
import { Board } from "./Board";
import { PipelineSummary } from "./PipelineSummary";

export function PipelinePage() {
  const deals = useDealList();
  const { move, failed, dismiss } = useMoveDeal();
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState<StageKey | null>(null);

  return (
    <>
      <PageHeader
        title="Pipeline"
        sub="Drag a card to change its stage or its place"
        actions={
          <Button icon={<Plus size={16} />} onClick={() => setAdding("new")}>
            Add deal
          </Button>
        }
      />
      {deals.isError ? <p className="form-error">{deals.error.message}</p> : null}
      {deals.data ? (
        <>
          <PipelineSummary deals={deals.data} search={search} onSearch={setSearch} />
          {failed ? (
            <div className="notice" role="alert">
              <span>{failed}</span>
              <button type="button" className="icon-btn" aria-label="Dismiss" onClick={dismiss}>
                <X size={15} />
              </button>
            </div>
          ) : null}
          <div className="board-scroll">
            <Board deals={deals.data} search={search} onMove={move} onAdd={setAdding} />
          </div>
        </>
      ) : null}
      {adding ? <DealFormDrawer stage={adding} onClose={() => setAdding(null)} /> : null}
    </>
  );
}
