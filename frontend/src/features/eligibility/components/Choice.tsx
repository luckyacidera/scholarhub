import { Label } from "../../../components/ui/label";

const selectStyle = "mt-2 min-h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground";
type ChoiceProps = { id: string; label: string; hint?: string; options: readonly (readonly [string, string])[];
  value: string; onChange: (value: string) => void };
export function Choice({ id, label, hint, options, value, onChange }: ChoiceProps) {
  return <div><Label htmlFor={id}>{label}</Label>
    <select id={id} className={selectStyle} value={value} onChange={e => onChange(e.currentTarget.value)}>
      {options.map(([key,text]) => <option key={key} value={key}>{text}</option>)}
    </select>{hint && <p className="mt-2 text-xs leading-5 text-muted">{hint}</p>}</div>;
}

