import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldPathValue } from "react-hook-form";
import { ArrowLeft, ArrowRight, Check, ChevronDown, RotateCcw } from "lucide-react";
import { BrowseSectionTabs } from "../../../components/BrowseSectionTabs";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { toFormValues, useEligibilityScreening, useStudentEligibility } from "../api/use-eligibility-screening";
import { Choice } from "../components/Choice";
import { ResultRow } from "../components/ResultRow";
import { eligibilityWizardSchema, initialWizardValues, type EligibilityWizardValues } from "../schema";

const regions = ["NCR", "CAR", "Region I — Ilocos", "Region II — Cagayan Valley", "Region III — Central Luzon",
  "Region IV-A — CALABARZON", "MIMAROPA", "Region V — Bicol", "Region VI — Western Visayas",
  "Region VII — Central Visayas", "Region VIII — Eastern Visayas", "Region IX — Zamboanga Peninsula",
  "Region X — Northern Mindanao", "Region XI — Davao", "Region XII — SOCCSKSARGEN",
  "Region XIII — Caraga", "BARMM", "Other / unsure"];
const steps = [
  { title: "Education", details: "Study program, year level and academic performance." },
  { title: "School and location", details: "Enrollment, school type and region." },
  { title: "Household", details: "Income, 4Ps and other financial aid." },
  { title: "Family", details: "OFW relationships and other program-specific circumstances." },
  { title: "Review", details: "Check your answers and run preliminary screening." },
] as const;
const stepFields: (keyof EligibilityWizardValues)[][] = [
  ["yearLevel", "program", "field", "stemStrand", "topFivePercent", "gwaPercent"],
  ["region", "institutionType", "currentlyEnrolled", "filipinoCitizen", "firstUndergraduateDegree"],
  ["householdIncomeAnnualPhp", "fourPsHousehold", "listahananHousehold", "hasOtherNationalScholarship"],
  ["ofwDependent", "ofwMonthlySalaryUsd", "coconutFarmerDependent"],
  ["reviewConsent"],
];
const yesNo = [ ["unknown", "Not sure / prefer not to say"], ["yes", "Yes"], ["no", "No"] ] as const;

export function EligibilityPage() {
  const [step, setStep] = useState(0);
  const screening = useEligibilityScreening();
  const profile = useStudentEligibility();
  const [editing, setEditing] = useState(false);
  const [stepsExpanded, setStepsExpanded] = useState(false);
  const { register, handleSubmit, watch, getValues, trigger, setValue, reset: resetForm, formState: { errors } } = useForm<EligibilityWizardValues>({
    resolver: zodResolver(eligibilityWizardSchema), defaultValues: initialWizardValues, mode: "onBlur",
  });
  useEffect(() => {
    if (profile.data?.answers) resetForm(toFormValues(profile.data.answers));
  }, [profile.data?.answers, resetForm]);
  const values = watch();
  const setChoice = <K extends keyof EligibilityWizardValues>(key: K, value: FieldPathValue<EligibilityWizardValues, K>) => setValue(key, value, { shouldValidate: true });
  async function next() {
    const valid = await trigger(stepFields[step] ?? []);
    if (valid) setStep(current => Math.min(steps.length - 1, current + 1));
  }
  function reset() { screening.reset(); setStep(0); setEditing(true); }
  const result = screening.data ?? (!editing ? profile.data?.screening : null);
  return <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
    <div className="mb-8">
      <h1 className="min-h-8 text-2xl font-semibold leading-8 tracking-tight">Student eligibility profile</h1>
      <p className="mt-2 min-h-12 text-sm leading-6 text-muted sm:min-h-6">Save your profile once to find scholarship matches.</p>
      <div className="mt-6"><BrowseSectionTabs /></div>
    </div>
    {profile.isPending ? <p role="status" className="py-8 text-sm text-muted">Loading your saved profile…</p> : profile.isError ? <p role="alert" className="py-8 text-sm">Unable to load your profile. <Button variant="outline" onClick={() => void profile.refetch()}>Retry</Button></p> : <>
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
      <section aria-label="Screening steps" className="min-w-0 overflow-hidden rounded-lg border border-border bg-surface lg:col-span-2">
        <button type="button" aria-expanded={stepsExpanded} aria-controls="eligibility-steps" onClick={() => setStepsExpanded(value => !value)} className="flex min-h-12 w-full items-center justify-between gap-3 px-5 py-3 text-left lg:hidden">
          <span className="text-sm font-medium">Eligibility screening</span>
          <span className="inline-flex items-center gap-2 text-xs text-muted">{result ? "Complete" : `Step ${step + 1} of ${steps.length}`}<ChevronDown size={16} className={`transition-transform ${stepsExpanded ? "rotate-180" : ""}`}/></span>
        </button>
        <div className="hidden min-h-12 items-center justify-between gap-3 border-b border-border px-5 py-3 lg:flex">
          <h2 className="text-sm font-medium">Eligibility screening</h2>
          <span className="text-xs text-muted">{result ? "Complete" : `Step ${step + 1} of ${steps.length}`}</span>
        </div>
        <div id="eligibility-steps" className={`${stepsExpanded ? "block" : "hidden"} border-t border-border lg:block lg:border-t-0`}>
        <ol className="divide-y divide-border">
          {steps.map((item, index) => <li key={item.title} aria-current={!result && step === index ? "step" : undefined} className={`flex items-start gap-3 px-5 py-4 ${!result && step === index ? "bg-accent-subtle" : ""}`}>
            <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${result || index < step ? "bg-accent text-accent-foreground" : "bg-surface-muted text-muted"}`}>
              {result || index < step ? <Check size={14} aria-hidden="true" /> : index + 1}
            </span>
            <div><h3 className="text-sm font-semibold">{item.title}</h3><p className="mt-1 text-xs leading-5 text-muted">{item.details}</p></div>
          </li>)}
        </ol>
        <p className="border-t border-border px-5 py-4 text-xs leading-5 text-muted">With your consent, these answers are saved privately to your account for future matching. You can clear them from Profile settings.</p>
        </div>
      </section>
      <div className="min-w-0 rounded-lg border border-border bg-surface p-5 sm:p-6 lg:col-span-3">
    {result ? <section aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div><p className="font-mono text-xs text-muted">SCREENING RESULTS</p><h2 className="mt-1 font-heading text-lg font-semibold">Programs to review</h2></div>
        <Button type="button" variant="outline" onClick={reset}><RotateCcw size={16} strokeWidth={1.5} /> Edit answers</Button>
      </div>
      <p className="mt-4 text-sm leading-6 text-muted">{result.disclaimer}</p>
      <Button asChild className="mt-4"><Link to="/scholarships">Browse your scholarship matches</Link></Button>
      {result.items.length === 0 ? <p className="mt-6 text-sm text-muted">No scholarship records are published yet. Try again after the scholarship office adds listings.</p> : result.items.map(item => <ResultRow key={item.scholarshipId} item={item} />)}
    </section> : <form noValidate onSubmit={event => void handleSubmit(data => screening.mutate(data))(event)}>
      <div className="mb-8 border-b border-border pb-5">
        <div className="flex items-center justify-between text-xs text-muted"><span>Step {step + 1} of {steps.length}</span><span>{steps[step]?.title}</span></div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-sm bg-surface-muted" aria-hidden="true"><div className="h-full bg-accent transition-[width] duration-150" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
      </div>
      <h2 className="font-heading text-lg font-semibold">{steps[step]?.title}</h2>
      <p className="mt-2 text-sm text-muted">{steps[step]?.details}</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {step === 0 && <>
          <Choice id="yearLevel" label="Current year level" value={values.yearLevel} onChange={v => setChoice("yearLevel", v as EligibilityWizardValues["yearLevel"])} options={[["unknown","Select year level"],["grade12","Graduating Grade 12"],["incoming","SHS graduate / incoming college"],["1","College year 1"],["2","College year 2"],["3","College year 3"],["4","College year 4 or higher"],["graduate","Already finished college"]]} />
          {errors.yearLevel && <p role="alert" className="text-xs text-danger sm:col-span-2">{errors.yearLevel.message}</p>}
          <Choice id="field" label="Intended / current field" value={values.field} onChange={v => setChoice("field", v as EligibilityWizardValues["field"])} options={[["unknown","Not sure"],["stem","Science and technology"],["other","Other field"]]} />
          <div className="sm:col-span-2"><Label htmlFor="program">Degree program or intended course</Label><Input list="degree-program-options" role="combobox" aria-autocomplete="list" aria-controls="degree-program-options" id="program" className="mt-2" placeholder="e.g. BS Information Technology" maxLength={120} {...register("program")} /><datalist id="degree-program-options">{["BS Information Technology", "BS Computer Science", "BS Information Systems", "BS Civil Engineering", "BS Electrical Engineering", "BS Mechanical Engineering", "BS Electronics Engineering", "BS Nursing", "BS Accountancy", "BS Business Administration", "BS Agriculture", "BS Biology", "BS Psychology", "Bachelor of Elementary Education", "Bachelor of Secondary Education", "BA Communication", "BS Hospitality Management", "BS Tourism Management", "BS Mathematics", "BS Social Work"].map(program=><option key={program} value={program}/>)}</datalist><p className="mt-2 text-xs text-muted">Exact course is used for context; official priority-course lists still require verification.</p>{errors.program && <p role="alert" className="mt-1 text-xs text-danger">{errors.program.message}</p>}</div>
          <Choice id="strand" label="Senior high school strand" value={values.stemStrand} onChange={v => setChoice("stemStrand", v as EligibilityWizardValues["stemStrand"])} options={[["unknown","Not sure"],["stem","STEM"],["nonstem","Non-STEM"]]} />
          <div><Label htmlFor="gwa">GWA on a 0–100 percentage scale</Label><Input id="gwa" className="mt-2" inputMode="decimal" placeholder="e.g. 94.5 (optional)" {...register("gwaPercent")} /><p className="mt-2 text-xs text-muted">Do not enter 1.00–5.00 scale grades here. Convert only with your school’s official equivalence.</p>{errors.gwaPercent && <p role="alert" className="mt-1 text-xs text-danger">{errors.gwaPercent.message}</p>}</div>
          {values.stemStrand === "nonstem" && <Choice id="top5" label="Top 5% of your non-STEM class?" value={values.topFivePercent} onChange={v => setChoice("topFivePercent", v as EligibilityWizardValues["topFivePercent"])} options={yesNo} />}
        </>}
        {step === 1 && <>
          <Choice id="institution" label="School type" value={values.institutionType} onChange={v => setChoice("institutionType", v as EligibilityWizardValues["institutionType"])} options={[["unknown","Not sure"],["suc","State university / college"],["luc","Local university / college"],["private","Private HEI"],["other","Other"]]} />
          <Choice id="enrolled" label="Currently enrolled in college?" value={values.currentlyEnrolled} onChange={v => setChoice("currentlyEnrolled", v as EligibilityWizardValues["currentlyEnrolled"])} options={yesNo} />
          <Choice id="residency" label="Within your program's maximum residency period?" value={values.withinResidencyLimit} onChange={v => setChoice("withinResidencyLimit", v as EligibilityWizardValues["withinResidencyLimit"])} options={yesNo} hint="Ask your registrar if unsure; approved leave and program duration affect this rule." />
          <Choice id="natural-born" label="Natural-born Filipino citizen?" value={values.naturalBornCitizen} onChange={v => setChoice("naturalBornCitizen", v as EligibilityWizardValues["naturalBornCitizen"])} options={yesNo} />
          <Choice id="college-units" label="Have you earned college or technical/vocational units?" value={values.hasPostSecondaryUnits} onChange={v => setChoice("hasPostSecondaryUnits", v as EligibilityWizardValues["hasPostSecondaryUnits"])} options={yesNo} />
          <Choice id="priority-program" label="Confirmed your degree and institution on DOST's priority list?" value={values.priorityProgramConfirmed} onChange={v => setChoice("priorityProgramConfirmed", v as EligibilityWizardValues["priorityProgramConfirmed"])} options={yesNo} />
          <Choice id="region" label="Home region" value={values.region} onChange={v => setChoice("region", v)} options={[["","Not selected / unsure"], ...regions.map(x => [x,x] as const)]} />
          <Choice id="institution" label="School type" value={values.institutionType} onChange={v => setChoice("institutionType", v as EligibilityWizardValues["institutionType"])} options={[["unknown","Not sure"],["suc","State university or college (SUC)"],["luc","Local university or college (LUC)"],["private","Private higher education institution"],["other","Other"]]} />
          <Choice id="enrolled" label="Currently enrolled in college?" value={values.currentlyEnrolled} onChange={v => setChoice("currentlyEnrolled", v as EligibilityWizardValues["currentlyEnrolled"])} options={yesNo} />
          <Choice id="citizen" label="Filipino citizen?" value={values.filipinoCitizen} onChange={v => setChoice("filipinoCitizen", v as EligibilityWizardValues["filipinoCitizen"])} options={yesNo} />
          <Choice id="degree" label="Is this your first undergraduate degree?" value={values.firstUndergraduateDegree} onChange={v => setChoice("firstUndergraduateDegree", v as EligibilityWizardValues["firstUndergraduateDegree"])} options={yesNo} />
        </>}
        {step === 2 && <>
          <div className="sm:col-span-2"><Label htmlFor="income">Combined annual household income (PHP)</Label><Input id="income" inputMode="decimal" className="mt-2" placeholder="e.g. 300000 (optional)" {...register("householdIncomeAnnualPhp")} /><p className="mt-2 text-xs leading-5 text-muted">Use annual gross income before deductions where applicable. Leave blank rather than guessing.</p>{errors.householdIncomeAnnualPhp && <p role="alert" className="mt-1 text-xs text-danger">{errors.householdIncomeAnnualPhp.message}</p>}</div>
          <Choice id="fourps" label="Member of a 4Ps household?" value={values.fourPsHousehold} onChange={v => setChoice("fourPsHousehold", v as EligibilityWizardValues["fourPsHousehold"])} options={yesNo} />
          <Choice id="listahanan" label="Household in DSWD Listahanan?" value={values.listahananHousehold} onChange={v => setChoice("listahananHousehold", v as EligibilityWizardValues["listahananHousehold"])} options={yesNo} />
          <div className="sm:col-span-2"><Choice id="national" label="Receiving another recurring national government student-aid grant?" value={values.hasOtherNationalScholarship} onChange={v => setChoice("hasOtherNationalScholarship", v as EligibilityWizardValues["hasOtherNationalScholarship"])} options={yesNo} hint="Exclude free tuition under RA 10931. One-time AICS / SMART assistance has specific exceptions; confirm with CHEDRO." /></div>
        </>}
        {step === 3 && <>
          <Choice id="owwa-active" label="Is your OFW parent's OWWA membership active?" value={values.activeOwwaMembership} onChange={v => setChoice("activeOwwaMembership", v as EligibilityWizardValues["activeOwwaMembership"])} options={yesNo} />
          <Choice id="ofw" label="Parent/guardian is an OFW and you are a dependent?" value={values.ofwDependent} onChange={v => setChoice("ofwDependent", v as EligibilityWizardValues["ofwDependent"])} options={yesNo} />
          {values.ofwDependent !== "no" && <div><Label htmlFor="ofwsalary">OFW monthly salary in USD (optional)</Label><Input id="ofwsalary" inputMode="decimal" className="mt-2" placeholder="e.g. 900" {...register("ofwMonthlySalaryUsd")} /><p className="mt-2 text-xs text-muted">Needed only for OWWA programs that specify an OFW salary ceiling.</p>{errors.ofwMonthlySalaryUsd && <p role="alert" className="mt-1 text-xs text-danger">{errors.ofwMonthlySalaryUsd.message}</p>}</div>}
          <div className="sm:col-span-2"><Choice id="coconut" label="Registered coconut farmer or dependent?" value={values.coconutFarmerDependent} onChange={v => setChoice("coconutFarmerDependent", v as EligibilityWizardValues["coconutFarmerDependent"])} options={yesNo} hint="Optional, used for the CHED–PCA scholarship program." /></div>
        </>}
        {step === 4 && <div className="sm:col-span-2 space-y-5">
          <dl className="grid gap-4 border-y border-border py-5 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-muted">Year level</dt><dd className="mt-1">{getValues("yearLevel")}</dd></div>
            <div><dt className="text-xs text-muted">Program</dt><dd className="mt-1">{getValues("program") || "Not provided"}</dd></div>
            <div><dt className="text-xs text-muted">Region</dt><dd className="mt-1">{getValues("region") || "Not provided"}</dd></div>
            <div><dt className="text-xs text-muted">Income</dt><dd className="mt-1">{getValues("householdIncomeAnnualPhp") ? "Provided" : "Not provided"}</dd></div>
          </dl>
          <p className="text-sm leading-6 text-muted">Results are preliminary. Scholarship rules, intake windows and available slots can change.</p>
          <label className="flex min-h-10 items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4 accent-accent" {...register("reviewConsent")} /><span>I agree to save these education, household and family answers privately to my account for scholarship matching. I understand the provider decides final eligibility.</span></label>
          {errors.reviewConsent && <p role="alert" className="text-xs text-danger">{errors.reviewConsent.message}</p>}
        </div>}
      </div>
      {screening.isError && <p role="alert" className="mt-6 text-sm text-danger">{screening.error.message || "Could not run screening. Please retry."}</p>}
      <div className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-6">
        <Button type="button" variant="outline" onClick={() => setStep(current => Math.max(0,current-1))} disabled={step === 0}><ArrowLeft size={16} strokeWidth={1.5} /> Back</Button>
        {step < steps.length - 1 ? <Button type="button" onClick={() => void next()}>Continue <ArrowRight size={16} strokeWidth={1.5} /></Button>
        : <Button type="submit" disabled={screening.isPending}> {screening.isPending ? "Saving…" : "Save profile and see matches"} <Check size={16} strokeWidth={1.5} /></Button>}
      </div>
    </form>}
      </div>
    </div>
    </>}
  </main>;
}
