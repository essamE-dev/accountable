type Props = { onCancel: () => void; busy: boolean; error?: string | null };

export function FormActions({ onCancel, busy, error }: Props) {
  return (
    <>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="form-actions">
        <button type="button" className="btn plain" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Saving" : "Save"}
        </button>
      </div>
    </>
  );
}
