import { ArrowUpRight, Bell, BookOpen, Check, ListChecks, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../../components/ui/button";
import { MarketingHeader } from "../components/MarketingHeader";
import { PhoneArtwork } from "../components/PhoneArtwork";

const features = [
  { title: "Find scholarship programs", body: "Explore listings with official-source links and visible verification status.", icon: Search },
  { title: "Track preparation", body: "Use eligibility and document checklists for scholarships you follow.", icon: ListChecks },
  { title: "Monitor deadlines", body: "Choose optional reminders for listings with confirmed dates.", icon: Bell },
] as const;
const steps = [
  { title: "Discover", body: "Browse programs and read the source provided by the scholarship office.", icon: Search },
  { title: "Review", body: "Track a program and mark requirements you have reviewed or prepared.", icon: BookOpen },
  { title: "Apply", body: "Submit through the provider's official process, then record your preparation stage.", icon: Check },
] as const;
const findings = [
  { value: "52%", label: "Reported missing a scholarship opportunity" },
  { value: "78%", label: "Wanted eligibility information first" },
  { value: "93%", label: "Considered deadline alerts useful" },
] as const;

export function LandingPage() {
  return (
    <div className="landing-page min-h-dvh bg-background text-foreground">
      <a href="#main-content" className="sr-only rounded-md bg-surface p-3 focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50">Skip to content</a>
      <MarketingHeader />
      <main id="main-content">
        <section className="landing-hero border-b border-border">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-5 pb-14 pt-6 sm:gap-8 sm:px-6 sm:pt-10 lg:grid-cols-[1fr_1.1fr] lg:gap-6 lg:py-20">
            <div className="order-2 mx-auto w-full max-w-xl text-center lg:order-1 lg:mx-0 lg:py-8 lg:text-left">
              <h1 className="landing-title mx-auto max-w-xl font-heading font-semibold lg:mx-0">
                Organize scholarships <span className="text-accent">in one place.</span>
              </h1>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-muted sm:mt-6 sm:text-base sm:leading-7 lg:mx-0">
                Discover programs, track your preparation, and keep requirements together in ScholarHub.
              </p>
              <div className="mx-auto mt-6 flex w-full max-w-sm flex-col gap-3 sm:mt-8 sm:max-w-none sm:flex-row sm:justify-center lg:mx-0 lg:justify-start">
                <Button asChild className="landing-primary h-12 w-full rounded-xl px-6 text-sm sm:w-auto"><Link to="/register">Get started<ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" /></Link></Button>
                <Button asChild variant="outline" className="h-12 w-full rounded-xl px-6 text-sm sm:w-auto"><Link to="/scholarships">Browse scholarships</Link></Button>
              </div>
              <div className="mt-7 sm:mt-10">
                <p className="text-xs text-muted sm:text-sm">Explore programs from recognized providers</p>
                <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-heading text-sm font-semibold text-foreground lg:justify-start">
                  <span>CHED</span><span aria-hidden="true" className="text-subtle">|</span>
                  <span>DOST-SEI</span><span aria-hidden="true" className="text-subtle">|</span>
                  <span>UniFAST</span><span aria-hidden="true" className="text-subtle">|</span>
                  <span>OWWA</span>
                </p>
              </div>
            </div>
            <div className="landing-art order-1 mx-auto flex w-80 max-w-full items-center justify-center sm:w-96 md:w-112 lg:order-2 lg:-mt-10 lg:min-h-128 lg:w-full lg:self-start" aria-label="Illustrative ScholarHub mobile app screen">
              <PhoneArtwork variant="landing" />
            </div>
          </div>
        </section>

        <section className="landing-features mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16" aria-labelledby="features-title">
          <h2 id="features-title" className="sr-only">ScholarHub features</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {features.map(({ title, body, icon: Icon }) => (
              <article key={title} className="flex items-start gap-4 border-b border-border py-5 md:border-b-0 md:border-r md:py-2 md:pr-6 last:border-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-muted text-accent"><Icon size={20} strokeWidth={1.5} aria-hidden="true" /></div>
                <div><h3 className="font-heading text-sm font-semibold">{title}</h3><p className="mt-2 text-xs leading-5 text-muted sm:text-sm sm:leading-6">{body}</p></div>
              </article>
            ))}
          </div>
        </section>

        <section id="impact" className="landing-research" aria-labelledby="impact-title">
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6 sm:py-20">
            <div className="max-w-2xl">
              <h2 id="impact-title" className="font-heading text-2xl font-semibold tracking-tight sm:text-4xl">Why clear scholarship information matters</h2>
              <p className="mt-3 text-sm leading-6 text-muted">A projected survey of 108 college students highlighted barriers to discovering and preparing for scholarship opportunities.</p>
            </div>
            <div className="mt-8 grid gap-6 border-t border-border pt-8 sm:grid-cols-3 sm:gap-8">
              {findings.map((finding) => (
                <div key={finding.value}>
                  <p className="font-heading text-5xl font-semibold tracking-tight sm:text-6xl">{finding.value}</p>
                  <p className="mt-2 max-w-xs text-xs leading-5 text-muted sm:text-sm sm:leading-6">{finding.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="landing-steps mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-6 sm:py-24">
          <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">How it works</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map(({ title, body, icon: Icon }, index) => (
              <div key={title} className="flex items-start gap-4 border-t border-border pt-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-muted text-accent"><Icon size={20} strokeWidth={1.5} aria-hidden="true" /></span>
                <div><h3 className="font-heading text-lg font-semibold">{index + 1}. {title}</h3><p className="mt-3 text-sm leading-6 text-muted">{body}</p></div>
              </div>
            ))}
          </div>
        </section>
        <section id="for-schools" className="scroll-mt-20 border-t border-border bg-surface-muted">
          <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-14 sm:px-6 sm:py-20 md:flex-row md:items-center md:justify-between">
            <div><h2 className="font-heading text-2xl font-semibold sm:text-3xl">For scholarship offices</h2><p className="mt-4 max-w-xl text-sm leading-6 text-muted">Authorized OSAS officers review official sources, maintain listings, and publish announcements.</p></div>
            <Button asChild variant="outline" className="h-12 rounded-xl px-6"><Link to="/login">Officer sign in<ArrowUpRight size={16} aria-hidden="true" /></Link></Button>
          </div>
        </section>
      </main>
    </div>
  );
}
