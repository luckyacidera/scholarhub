import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "../../../components/ui/button";
import { Label } from "../../../components/ui/label";
import { Badge } from "../../../components/ui/badge";
import { profileSchema, type ProfileValues } from "../schemas";
import { apiRequest } from "../../../lib/api/client";
import type { AudienceSignal } from "../types";

type Props = { audience: AudienceSignal; scholarshipId: string };
type Screening = { status: "possibleMatch" | "possibleMismatch"; reasons: string[]; disclaimer: string };

export function ProfileMatch({ scholarshipId }: Props) {
  const [result, setResult] = useState<Screening | null>(null);
  const [message, setMessage] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema), defaultValues: { yearLevel: "1", field: "other", ofwDependent: "no" },
  });
  async function evaluate(values: ProfileValues) {
    setResult(null);setMessage("");
    try {
      const next = await apiRequest<Screening>("/eligibility/check", { method: "POST", body: JSON.stringify({
        scholarshipId, yearLevel: values.yearLevel, field: values.field, ofwDependent: values.ofwDependent === "yes",
      }) });
      setResult(next);
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "Unable to check possible fit."); }
  }
  return <section className="border-t border-border py-6" aria-labelledby="fit-heading">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 id="fit-heading" className="text-base font-semibold">Check possible fit</h3><Badge>Initial screening</Badge></div>
    <p className="mt-1 text-sm leading-6 text-muted">A short screening against the listing audience, not the complete published criteria. No answers are stored.</p>
    <form className="mt-4 grid gap-4 sm:grid-cols-3" noValidate onSubmit={event => void handleSubmit(evaluate)(event)}>
      <div><Label htmlFor={`year-${scholarshipId}`}>Year level</Label>
        <select id={`year-${scholarshipId}`} aria-describedby={errors.yearLevel ? `year-error-${scholarshipId}` : undefined}
          className="mt-2 h-10 w-full rounded-md border border-border-strong bg-surface px-2 text-sm text-foreground" {...register("yearLevel")}>
          <option value="incoming">Incoming first year</option><option value="1">1st year</option><option value="2">2nd year</option><option value="3">3rd year</option><option value="4">4th year</option>
        </select>{errors.yearLevel && <p role="alert" id={`year-error-${scholarshipId}`} className="mt-1 text-xs text-danger">{errors.yearLevel.message}</p>}</div>
      <div><Label htmlFor={`field-${scholarshipId}`}>Field of study</Label>
        <select id={`field-${scholarshipId}`} className="mt-2 h-10 w-full rounded-md border border-border-strong bg-surface px-2 text-sm text-foreground" {...register("field")}>
          <option value="other">Other / undecided</option><option value="stem">Science and technology</option></select></div>
      <div><Label htmlFor={`ofw-${scholarshipId}`}>OFW dependent</Label>
        <select id={`ofw-${scholarshipId}`} className="mt-2 h-10 w-full rounded-md border border-border-strong bg-surface px-2 text-sm text-foreground" {...register("ofwDependent")}><option value="no">No</option><option value="yes">Yes</option></select></div>
      <div className="sm:col-span-3"><Button type="submit" variant="outline" disabled={isSubmitting}>Check possible fit</Button></div>
    </form>
    {message && <p role="alert" className="mt-3 text-sm text-danger">{message}</p>}
    {result && <div className="mt-4 border-t border-border pt-4" role="status">
      <p className="text-sm font-medium">{result.status === "possibleMatch" ? "Possible match" : "Possible mismatch"}</p>
      {result.reasons.map((reason,index) => <p key={index} className="mt-2 text-sm text-muted">{reason}</p>)}
      <p className="mt-2 text-xs text-muted">{result.disclaimer}</p>
    </div>}
  </section>;
}
