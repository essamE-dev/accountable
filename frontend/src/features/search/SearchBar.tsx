import { Search } from "lucide-react";
import { type FocusEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { type SearchGroup, type SearchResults, useSearch } from "./api";
import "./SearchBar.css";

const LABEL = "Search organizations, contacts and deals";

// Each kind's name in the API is also its section's address.
const KINDS = [
  { kind: "organizations", heading: "Organizations" },
  { kind: "contacts", heading: "Contacts" },
  { kind: "deals", heading: "Deals" },
] as const;

function headingFor(name: string, { total, results }: SearchGroup) {
  return total > results.length ? `${name}, ${results.length} of ${total}` : name;
}

/** The groups that have matches, and the same results as one list for the arrow keys. */
function arrange(data: SearchResults | undefined) {
  if (!data) return { groups: [], all: [] };
  const groups = KINDS.filter(({ kind }) => data[kind].results.length > 0).map(
    ({ kind, heading }) => ({
      heading: headingFor(heading, data[kind]),
      results: data[kind].results.map((result) => ({
        ...result,
        address: `/${kind}/${result.id}`,
      })),
    }),
  );
  return { groups, all: groups.flatMap((group) => group.results) };
}

/** The search box in the top bar, and the list of results under it (spec UI-26 to UI-28). */
export function SearchBar() {
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(0);
  const navigate = useNavigate();
  const id = useId();
  const highlightedOption = useRef<HTMLButtonElement>(null);

  const text = typed.trim();
  const { data, isError, refetch } = useSearch(text);
  const { groups, all } = arrange(data);
  const showsList = open && all.length > 0;
  const highlighted = showsList ? all[Math.min(position, all.length - 1)] : undefined;
  const optionId = (address: string) => `${id}${address}`;

  useEffect(() => {
    highlightedOption.current?.scrollIntoView({ block: "nearest" });
  }, [highlighted?.address]);

  function show() {
    setPosition(0);
    setOpen(true);
  }

  function openResult(address: string) {
    setTyped("");
    setOpen(false);
    void navigate(address);
  }

  function move(step: number) {
    if (!highlighted) return show();
    setPosition((all.indexOf(highlighted) + step + all.length) % all.length);
  }

  function onKeyDown(event: KeyboardEvent) {
    // While an accented or Japanese letter is being composed, these keys belong to that.
    if (event.nativeEvent.isComposing) return;
    const actions: Record<string, () => void> = {
      ArrowDown: () => move(1),
      ArrowUp: () => move(-1),
      Escape: () => setOpen(false),
      Enter: () => {
        if (highlighted) openResult(highlighted.address);
        else if (open && isError) void refetch();
      },
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  let message: string | null = null;
  if (open && text && isError) message = "Search isn't working right now. Try again.";
  else if (open && data && all.length === 0) {
    message = `No organizations, contacts or deals match '${text}'`;
  }

  return (
    <div className="search-bar" role="search" onBlur={onBlur}>
      <label className="search">
        <Search size={16} aria-hidden="true" />
        <input
          type="text"
          role="combobox"
          aria-label={LABEL}
          placeholder={LABEL}
          autoComplete="off"
          spellCheck={false}
          aria-autocomplete="list"
          aria-expanded={showsList}
          aria-controls={showsList ? `${id}list` : undefined}
          aria-activedescendant={highlighted && optionId(highlighted.address)}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            show();
          }}
          onClick={() => {
            if (!open) show();
          }}
          onKeyDown={onKeyDown}
        />
      </label>
      {/* Always here, because a screen reader only announces changes to a status it already knows */}
      <div role="status">
        {message ? <p className="search-results search-message">{message}</p> : null}
      </div>
      {showsList ? (
        <div className="search-results" role="listbox" id={`${id}list`} aria-label="Results">
          {groups.map(({ heading, results }) => (
            <div key={heading} role="group" aria-label={heading}>
              <div className="search-heading" aria-hidden="true">
                {heading}
              </div>
              {results.map((result) => (
                <button
                  type="button"
                  tabIndex={-1}
                  key={result.id}
                  ref={result === highlighted ? highlightedOption : undefined}
                  id={optionId(result.address)}
                  role="option"
                  aria-selected={result === highlighted}
                  className="search-result"
                  // Keeps the focus in the box, so the list is still open when the click arrives
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setPosition(all.indexOf(result))}
                  onClick={() => openResult(result.address)}
                >
                  <span className="search-name">{result.name}</span>
                  <span className="search-detail">{result.detail}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
