import { useState } from "react";
import { ArrowLeft, ExternalLink, MessageSquareText, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { Button } from "../../../components/ui/button";
import { TrackingControls } from "../../../components/TrackingControls";
import { DeadlineLabel } from "../../../components/DeadlineLabel";
import { VerificationStatus } from "../../../components/VerificationStatus";
import { TrackedChecklists } from "./TrackedChecklists";
import { ScholarshipShareDialog } from "./ScholarshipShareDialog";
import type { Scholarship } from "../types";
import type { ScreeningItem } from "../../eligibility/api/use-eligibility-screening";
import { screeningStatusCopy } from "../../eligibility/screening-copy";

type Props = {
  scholarship: Scholarship;
  onBack: () => void;
  showBack?: boolean;
  assessment?: ScreeningItem;
  screeningDisclaimer?: string;
  publicView?: boolean;
};

type LinkedAnnouncement = { id: string; title: string; summary: string; officialUrl: string;
  publishedAt: string | null; verifiedAt: string | null; isSample: boolean };

export function ScholarshipDetail({ scholarship, onBack, showBack = false, assessment, screeningDisclaimer, publicView = false }: Props) {
  const [shareOpen, setShareOpen] = useState(false);
  const announcements = useQuery({ queryKey: ["scholarships", scholarship.id, "announcements"],
    queryFn: () => apiRequest<PageResult<LinkedAnnouncement>>(`/scholarships/${scholarship.id}/announcements?pageSize=5`) });
  return (
    <article className="w-full px-5 pb-8 sm:px-6">
      <header className="scholarship-detail-heading sticky top-0 z-20 -mx-5 border-b border-border bg-surface px-5 py-3 sm:-mx-6 sm:px-6 sm:py-5">
      {showBack && (
        <Button variant="ghost" size="sm" className="mb-2 -ml-3 lg:hidden" onClick={onBack}>
          <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.5} /> Back to results
        </Button>
      )}
      <p className="mb-1 text-[11px] text-muted sm:mb-3 sm:text-xs">Scholarship details · {scholarship.isSample ? "Sample record" : "Provider listing"}</p>
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 break-words text-base font-semibold leading-5 tracking-tight text-foreground sm:text-xl sm:leading-7">{scholarship.name}</h2>
        <button type="button" aria-label={`Share ${scholarship.name}`} title="Share scholarship" onClick={() => setShareOpen(true)} className="-mr-2 -mt-2 flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-muted hover:text-accent"><Share2 size={18} strokeWidth={1.5} aria-hidden="true" /></button>
      </div>
      <p className="mt-1 text-xs text-muted sm:mt-2 sm:text-sm">{scholarship.provider}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] sm:mt-4 sm:text-xs">
        {scholarship.sourceCheckedAt ? <span className="text-muted">Source checked {new Date(scholarship.sourceCheckedAt).toLocaleDateString("en-PH")}</span> : <VerificationStatus verifiedAt={scholarship.verifiedAt} />}
        <span className="text-muted">{scholarship.type}</span>
      </div>
      </header>
      <dl className="mt-5 grid gap-x-4 gap-y-4 text-sm lg:grid-cols-[1fr_1.4fr_1fr]">
        <div><dt className="text-sm text-muted">Applications open</dt><dd className="mt-1 font-sans text-xs font-normal leading-5">{scholarship.applicationsOpenAt ? new Date(scholarship.applicationsOpenAt).toLocaleDateString("en-PH") : "Confirm with provider"}</dd></div>
        <div>
          <dt className="text-sm text-muted">Deadline</dt>
          <dd className="mt-1 font-sans text-xs font-normal leading-5"><DeadlineLabel date={scholarship.deadlineAt} emphasis={false} /></dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Last updated</dt>
          <dd className="mt-1 font-sans text-xs font-normal leading-5 text-foreground">{scholarship.lastUpdatedAt ? new Date(scholarship.lastUpdatedAt).toLocaleDateString("en-PH") : "Not available"}</dd>
        </div>
      </dl>
      {scholarship.deadlineNote && <p className="mt-3 text-sm leading-6 text-muted">{scholarship.deadlineNote}</p>}
      <div className="mt-6 grid grid-cols-2 items-stretch gap-2">
        <Button asChild className="h-10 min-h-10 min-w-0 px-1.5 text-[11px] leading-4 sm:h-12 sm:min-h-12 sm:px-2 sm:text-xs">
          <a href={scholarship.officialUrl} target="_blank" rel="noopener noreferrer">
            Official source <ExternalLink size={16} strokeWidth={1.5} aria-hidden="true" />
          </a>
        </Button>
        {publicView ? <Button asChild variant="outline" className="h-10 min-h-10 min-w-0 px-2 text-[11px] sm:h-12 sm:text-xs"><Link to={`/login?returnTo=${encodeURIComponent(`/scholarships?selected=${scholarship.id}`)}`}>Sign in to track and check</Link></Button> : <TrackingControls scholarshipId={scholarship.id} compact />}

      </div>
      <section className="border-t border-border py-6">
        <h3 className="text-base font-semibold">About this program</h3>
        <p className="mt-2 max-w-prose text-sm leading-6 text-muted">{scholarship.description}</p>
      </section>
      <section className="border-t border-border py-6">
        <h3 className="text-base font-semibold">How to apply</h3>
        <p className="mt-2 text-sm text-muted">ScholarHub does not accept or approve scholarship applications.</p>
        <ol className="mt-4 space-y-3 text-sm">
          {(scholarship.applicationSteps?.length ? scholarship.applicationSteps : [
            "Confirm the current application period on the official website.",
            "Review the current eligibility and document requirements.",
            "Apply through the provider's official submission channel.",
          ]).map((step, index) => <li key={`${index}-${step}`} className="flex items-start gap-3">
            <span className="w-6 shrink-0 font-mono text-xs tabular-nums text-muted">{String(index + 1).padStart(2, "0")}</span>
            <span className="leading-6">{step}</span>
          </li>)}
        </ol>
        {!publicView && <Button asChild variant="outline" className="mt-5"><Link to={`/app/questions?compose=1&scholarshipId=${encodeURIComponent(scholarship.id)}`}><MessageSquareText size={16} strokeWidth={1.5} /> Ask the scholarship office</Link></Button>}
      </section>
      {!publicView && <section className="mt-8 border-t border-border pt-6" aria-labelledby="profile-eligibility">
        <h3 id="profile-eligibility" className="text-base font-semibold">Eligibility screening</h3>
        {assessment ? <>
          <p className={`mt-3 text-sm font-medium ${screeningStatusCopy[assessment.status].color}`}>{screeningStatusCopy[assessment.status].label}</p>
          {assessment.reasons.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-muted">{assessment.reasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}</ul>}
          <p className="mt-3 font-mono text-xs text-muted">Criteria: {assessment.criteriaSource}</p>
          <ul className="mt-4 divide-y divide-border">{assessment.checks?.map((check, index) => <li key={index} className="flex items-start justify-between gap-3 py-3 text-sm">
            <div><p>{check.criterion}</p><p className="mt-1 text-xs leading-5 text-muted">{check.explanation}</p></div>
            <span className={`shrink-0 text-xs font-medium ${check.status === "met" ? "text-success" : check.status === "unmet" ? "text-danger" : "text-muted"}`}>{check.status === "met" ? "Met" : check.status === "unmet" ? "Not met" : check.status === "unknown" ? "Missing answer" : "Self-check"}</span>
          </li>)}</ul>
          <p className="mt-3 text-xs leading-5 text-muted">{screeningDisclaimer ?? "Preliminary screening only. Providers decide final eligibility, prioritization, funding and admission. Confirm the current official intake."}</p>
        </> : <p className="mt-3 text-sm leading-6 text-muted">Save your <Link to="/eligibility" className="font-medium text-accent hover:underline">profile</Link> once to find scholarship matches.</p>}
      </section>}
      <section className="mt-8 border-t border-border py-6" aria-labelledby="award-details">
        <h3 id="award-details" className="text-base font-semibold">Award and obligations</h3>
        <dl className="mt-4 grid gap-5">
          <div><dt className="text-sm text-muted">Amount or benefits</dt><dd className="mt-1 text-sm">{scholarship.benefitAmount || "Not confirmed"}</dd></div>
          <div><dt className="text-sm text-muted">Duration</dt><dd className="mt-1 text-sm">{scholarship.benefitDuration || "Not confirmed"}</dd></div>
          <div className=""><dt className="text-sm text-muted">Return-service obligation</dt><dd className="mt-1 text-sm leading-6">{scholarship.returnService || "Not confirmed. Check the official scholarship terms."}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-muted">Details are shown only when provided by the scholarship office. Confirm current terms at the official source.</p>
      </section>
      {!publicView && <div className="mt-8">
        <TrackedChecklists scholarshipId={scholarship.id} eligibility={scholarship.eligibilityToConfirm} requirements={scholarship.sampleDocuments} />
      </div>}
      <section className="border-t border-border py-6">
        <h3 className="text-base font-semibold">Scholarship announcements</h3>
        <Link className="mt-3 inline-flex min-h-10 items-center text-xs text-accent hover:underline" to={`/announcements?selected=${encodeURIComponent(scholarship.id)}`}>View this scholarship’s announcement thread</Link>
        {announcements.isPending ? <div aria-label="Loading announcements" className="mt-4 h-16 bg-surface-muted" /> :
          announcements.isError ? <p role="alert" className="mt-3 text-sm text-muted">Could not load announcements. <Button size="sm" variant="outline" onClick={() => void announcements.refetch()}>Retry</Button></p> :
          announcements.data.items.length === 0 ? <p className="mt-3 text-sm text-muted">No published announcements linked to this scholarship.</p> :
          <div className="mt-4 divide-y divide-border border-y border-border">{announcements.data.items.map(notice => <div key={notice.id} className="py-4">
            <p className="text-sm font-medium">{notice.title}</p><p className="mt-2 text-xs leading-5 text-muted">{notice.summary}</p>
            <p className="mt-2 text-xs text-muted">{notice.isSample ? "Sample notice · Not verified" : notice.verifiedAt ? "OSAS verified notice" : "Not verified"}</p>
            <a className="mt-2 inline-block text-xs text-accent underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer" href={notice.officialUrl}>Official announcement source</a>
          </div>)}</div>}
      </section>
      <footer className="border-t border-border py-6">
        <p className="max-w-prose text-xs leading-5 text-muted">
          {scholarship.isSample ? "This is sample information, not an OSAS-verified listing." : "Check current details and instructions with the official provider."} Source: {scholarship.sourceDomain}.
        </p>
      </footer>
      <ScholarshipShareDialog scholarshipId={scholarship.id} scholarshipName={scholarship.name} open={shareOpen} onClose={() => setShareOpen(false)} />
    </article>
  );
}
