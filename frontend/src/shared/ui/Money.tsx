import { useId, useState } from "react";
import { formatMoney, formatMoneyShort } from "@/shared/lib/money";

type Props = { value: number; short?: boolean; className?: string };

/** A money figure. Short figures show the full amount on hover or focus. */
export function Money({ value, short = false, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const tipId = useId();
  const full = formatMoney(value);
  if (!short) return <span className={`mono ${className}`.trim()}>{full}</span>;
  const shortText = formatMoneyShort(value);
  if (shortText === full) return <span className={`mono ${className}`.trim()}>{full}</span>;
  return (
    <span
      className={`money-short mono ${className}`.trim()}
      title={full}
      aria-describedby={open ? tipId : undefined}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {shortText}
      {open ? (
        <span role="tooltip" id={tipId} className="money-tip">
          {full}
        </span>
      ) : null}
    </span>
  );
}
