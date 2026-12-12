import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  type RowData,
  useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { SearchBox } from "./ui/SearchBox";

export type Column<T extends RowData> = {
  id: string;
  header: string;
  /** The value used for sorting and searching. */
  value: (row: T) => string | number | null;
  /** How the cell looks. Defaults to the value. */
  cell?: (row: T) => ReactNode;
  align?: "right";
  /** Include in the search. Defaults to true for text, false for numbers. */
  searchable?: boolean;
};

type Props<T extends RowData> = {
  rows: T[];
  columns: Column<T>[];
  noun: [string, string];
  searchPlaceholder: string;
  onOpen?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  rowLabel?: (row: T) => string;
  toolbar?: ReactNode;
};

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
});

/** Searchable, sortable table with a sticky heading, row actions and a count (spec UI-2, UI-3). */
export function DataTable<T extends RowData>({
  rows,
  columns,
  noun,
  searchPlaceholder,
  onOpen,
  onEdit,
  onDelete,
  rowLabel,
  toolbar,
}: Props<T>) {
  const [search, setSearch] = useState("");

  const tableColumns = useMemo(() => {
    const helper = createColumnHelper<typeof features, T>();
    return helper.columns(
      columns.map((col) =>
        helper.accessor((row: T) => col.value(row) ?? "", {
          id: col.id,
          header: col.header,
          sortFn: "alphanumeric",
          sortUndefined: "last",
          enableGlobalFilter: col.searchable,
        }),
      ),
    );
  }, [columns]);

  const searchable = useMemo(() => {
    const first = rows[0];
    return new Set(
      columns
        .filter(
          (col) => col.searchable ?? (first === undefined || typeof col.value(first) !== "number"),
        )
        .map((col) => col.id),
    );
  }, [columns, rows]);

  const table = useTable({
    features,
    columns: tableColumns,
    data: rows,
    state: { globalFilter: search },
    onGlobalFilterChange: (updater) =>
      setSearch((old) => (typeof updater === "function" ? updater(old) : updater)),
    globalFilterFn: "includesString",
    getColumnCanGlobalFilter: (column) => searchable.has(column.id),
    sortDescFirst: false,
    enableSortingRemoval: false,
  });

  const visible = table.getRowModel().rows;
  const byId = new Map(columns.map((col) => [col.id, col]));
  const hasActions = Boolean(onEdit || onDelete);
  const [one, many] = noun;

  return (
    <section className="panel table-panel">
      <div className="table-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder={searchPlaceholder} />
        {toolbar}
        <span className="table-count mono">
          {visible.length} {visible.length === 1 ? one : many}
        </span>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const col = byId.get(header.column.id);
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      className={col?.align === "right" ? "right" : undefined}
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      <button
                        type="button"
                        className="sort-btn"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {col?.header}
                        {sorted === "asc" ? <ArrowUp size={13} aria-hidden="true" /> : null}
                        {sorted === "desc" ? <ArrowDown size={13} aria-hidden="true" /> : null}
                      </button>
                    </th>
                  );
                })}
                {hasActions ? (
                  <th className="actions-col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                ) : null}
              </tr>
            ))}
          </thead>
          <tbody>
            {visible.map((row) => {
              const label = rowLabel?.(row.original) ?? one;
              return (
                <tr
                  key={row.id}
                  className={onOpen ? "clickable" : undefined}
                  onClick={() => onOpen?.(row.original)}
                >
                  {row.getAllCells().map((cell) => {
                    const col = byId.get(cell.column.id)!;
                    return (
                      <td key={cell.id} className={col.align === "right" ? "right" : undefined}>
                        {col.cell ? col.cell(row.original) : col.value(row.original)}
                      </td>
                    );
                  })}
                  {hasActions ? (
                    <td className="actions-col" onClick={(e) => e.stopPropagation()}>
                      {onEdit ? (
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Edit ${label}`}
                          onClick={() => onEdit(row.original)}
                        >
                          <Pencil size={15} />
                        </button>
                      ) : null}
                      {onDelete ? (
                        <button
                          type="button"
                          className="icon-btn danger"
                          aria-label={`Delete ${label}`}
                          onClick={() => onDelete(row.original)}
                        >
                          <Trash2 size={15} />
                        </button>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
        {visible.length === 0 ? (
          <div className="empty">
            {search ? (
              <>
                <p>
                  No {many} match '{search}'
                </p>
                <button type="button" className="btn plain small" onClick={() => setSearch("")}>
                  Clear the search
                </button>
              </>
            ) : (
              <p>No {many} yet.</p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
