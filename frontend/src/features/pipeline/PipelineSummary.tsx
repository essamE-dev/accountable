import type { Deal } from "@/shared/api/types";
import { Money } from "@/shared/ui/Money";
import { SearchBox } from "@/shared/ui/SearchBox";
import { boardTotals } from "./pipeline";

type Props = { deals: Deal[]; search: string; onSearch: (value: string) => void };

/** Open deals, open value, expected revenue, late deals and the card search (spec UI-10). */
export function PipelineSummary({ deals, search, onSearch }: Props) {
  const totals = boardTotals(deals);
  return (
    <section className="panel summary" aria-label="Pipeline summary">
      <div>
        <div className="k">Open deals</div>
        <div className="v mono">{totals.openDeals}</div>
      </div>
      <div>
        <div className="k">Total open value</div>
        <div className="v">
          <Money value={totals.openValue} />
        </div>
      </div>
      <div>
        <div className="k">Expected revenue</div>
        <div className="v" data-testid="summary-expected">
          <Money value={totals.expected} />
        </div>
      </div>
      <div>
        <div className="k">Late</div>
        <div className="v mono late-figure">{totals.late}</div>
      </div>
      <div className="summary-search">
        <SearchBox value={search} onChange={onSearch} placeholder="Search deals" />
      </div>
    </section>
  );
}
