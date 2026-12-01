import { useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../../lib/api/client";
import { Button } from "../../../components/ui/button";
import { ConfirmationModal } from "../../../components/ConfirmationModal";
import { useState } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import type { StudentQuestion } from "../../operations/api/use-operations";
export function inquiryReference(id: string) { return `INQ-${id.replaceAll("-", "").slice(0, 8).toUpperCase()}`; }
export function InquiryTable({ items, basePath }: { items: StudentQuestion[]; basePath: string }) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const visibleSelected = selected.filter(id => items.some(item => item.id === id));
  async function removeSelected() {
    await apiRequest(basePath.startsWith("/osas/") ? "/osas/questions/batch-delete" : "/questions/batch-delete", { method: "POST", body: JSON.stringify({ ids: visibleSelected }) });
    setSelected([]);
    await cache.invalidateQueries({ queryKey: [basePath.startsWith("/osas/") ? "osas" : "student", "questions"] });
  }
  const allSelected = items.length > 0 && items.every(item => selected.includes(item.id));
  return <><div className="mt-6 flex min-h-10 items-center justify-between gap-3"><span className="text-xs text-muted">{visibleSelected.length} selected</span>{visibleSelected.length > 0 && <Button variant="dangerOutline" size="sm" disabled={!visibleSelected.length} onClick={()=>setDeleting(true)}><Trash2 size={15}/>Delete selected</Button>}</div><div className="relative mt-3 max-w-full overflow-x-auto pb-28"><table className="inquiry-table w-full border-collapse text-left text-sm">
    <caption className="sr-only">Scholarship inquiries</caption><thead><tr><th scope="col" className="inquiry-selection"><input type="checkbox" aria-label="Select all visible inquiries" checked={allSelected} ref={node => { if (node) node.indeterminate = !allSelected && items.some(item => selected.includes(item.id)); }} onChange={event => setSelected(event.target.checked ? items.map(item => item.id) : [])}/></th><th scope="col">Inquiry ID</th><th scope="col">Date</th><th scope="col">Scholarship</th><th scope="col">Status</th><th scope="col" className="relative"><span className="sr-only">Actions</span></th></tr></thead>
    <tbody>{items.map(item => <tr key={item.id} className={selected.includes(item.id) ? "relative bg-accent-subtle" : "relative hover:bg-surface-muted"}>
      <td className="inquiry-selection"><input type="checkbox" className="relative z-10" aria-label={`Select ${inquiryReference(item.id)}`} checked={selected.includes(item.id)} onChange={event => setSelected(current => event.target.checked ? [...current, item.id] : current.filter(id => id !== item.id))}/></td>
      <td className="whitespace-nowrap font-mono text-xs"><Link to={`${basePath}/${item.id}`} aria-label={`Open inquiry ${inquiryReference(item.id)}`} className="text-foreground underline decoration-border-strong underline-offset-4 hover:text-accent after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-accent">{inquiryReference(item.id)}</Link></td>
      <td className="whitespace-nowrap text-xs text-muted"><time dateTime={item.createdAtUtc}>{new Date(item.createdAtUtc).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" })}</time></td>
      <td className="min-w-48">{item.scholarshipName || "Scholarship inquiry"}</td>
      <td className="text-xs"><span className={item.status === "Answered" ? "text-success" : "text-muted"}>{item.status === "Answered" ? "Answered" : "Awaiting reply"}</span></td>
      <td className="w-12"><details className="account-actions relative z-10"><summary aria-label={`Actions for ${inquiryReference(item.id)}`}><MoreHorizontal size={16}/></summary><div className="account-actions-menu"><button type="button" onClick={() => navigate(`${basePath}/${item.id}`)}>Open inquiry</button></div></details></td>
    </tr>)}{!items.length && <tr><td colSpan={6} className="py-10 text-center text-muted">No inquiries yet.</td></tr>}</tbody>
  </table></div><ConfirmationModal open={deleting} title="Delete selected inquiries?" description={`Permanently delete ${visibleSelected.length} selected inquiries and their replies? This cannot be undone.`} confirmLabel="Delete selected" disabled={!visibleSelected.length} onClose={()=>setDeleting(false)} onConfirm={removeSelected}/></>;
}
