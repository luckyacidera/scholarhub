import { Link, Navigate } from "react-router-dom";
import { FileText, ClipboardCheck, Megaphone, MessageSquareText } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { useAuth } from "../../../app/AuthProvider";
import { useOfficerOverview } from "../../operations/api/use-operations";
export function OsasOverviewPage() {
  const {user,loading}=useAuth();const overview=useOfficerOverview();
  if(!loading&&!user?.roles.includes("Osas"))return <Navigate to="/scholarships" replace/>;
  return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-9 sm:px-6"><h1 className="font-heading text-2xl font-semibold">OSAS overview</h1><p className="mt-2 text-sm text-muted">Official-content publishing and student inquiries.</p>
    {overview.isPending?<div aria-label="Loading office data" className="mt-9 h-24 bg-surface-muted"/>:overview.isError?<p role="alert" className="mt-8">Could not load office metrics. <Button variant="outline" size="sm" onClick={()=>void overview.refetch()}>Retry</Button></p>:<div className="mt-9 grid grid-cols-2 gap-6 border-y border-border py-6 sm:grid-cols-4">{[
      ["Draft",overview.data.draft],["Awaiting review",overview.data.inReview],["Published",overview.data.published],["Open inquiries",overview.data.openQuestions]
    ].map(([title,count])=><div key={title}><p className="text-xs text-muted">{title}</p><p className="mt-2 font-heading text-2xl font-semibold tabular-nums">{count}</p></div>)}</div>}
    <div className="mt-12 grid gap-4 md:grid-cols-3">{[
      {title:"Scholarships",description:"Create, revise, review, verify and archive scholarship records.",to:"/osas/scholarships",icon:FileText},
      {title:"Announcements",description:"Publish, edit and remove official-source notices linked to programs.",to:"/osas/announcements",icon:Megaphone},
      {title:"Student inquiries",description:"Read submitted questions and send a response to the student.",to:"/osas/questions",icon:MessageSquareText}
    ].map(item=><Link key={item.to} to={item.to} className="border-t border-border py-6 hover:text-accent"><item.icon size={20} strokeWidth={1.5}/><h2 className="mt-4 text-base font-semibold">{item.title}</h2><p className="mt-2 text-sm leading-6 text-muted">{item.description}</p></Link>)}</div><div className="mt-8 flex items-center gap-2 text-xs text-muted"><ClipboardCheck size={16}/> Only officers may verify and publish scholarship records. Every change is audit logged.</div>
  </main>;
}
