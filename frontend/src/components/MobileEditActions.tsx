import { Button } from "./ui/Button";

interface Props {
  saving: boolean;
  error?: string | null;
  onSave: () => void;
  onCancel: () => void;
}

/** Repeat the header controls after the last editable field on long detail pages. */
export function MobileEditActions({ saving, error, onSave, onCancel }: Props) {
  return (
    <div className="space-y-2 md:hidden">
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="form-actions flex gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button onClick={onSave} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
      </div>
    </div>
  );
}
