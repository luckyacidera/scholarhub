function Bar({ width, height = "h-3" }: { width: string; height?: string }) {
  return <span className={`block ${height} ${width} rounded-sm bg-surface-muted`} />;
}

export function AnnouncementChannelsSkeleton() {
  return <div role="status" aria-label="Loading scholarship announcements" className="animate-pulse motion-reduce:animate-none">
    <span className="sr-only">Loading scholarship announcements</span>
    {[0, 1, 2, 3, 4].map(index => <div key={index} className="space-y-3 border-b border-border px-5 py-5">
      <Bar width={index % 2 ? "w-3/5" : "w-4/5"} height="h-4" />
      <Bar width="w-2/5" />
    </div>)}
  </div>;
}

export function AnnouncementThreadSkeleton({ header = false }: { header?: boolean }) {
  return <div role="status" aria-label="Loading announcement thread" className="animate-pulse motion-reduce:animate-none">
    <span className="sr-only">Loading announcement thread</span>
    {header && <div className="space-y-4 border-b border-border px-5 py-6 sm:px-6"><Bar width="w-3/4" height="h-5"/><div className="flex gap-8"><Bar width="w-1/4"/><Bar width="w-1/4"/></div></div>}
    <div className="space-y-5 px-5 py-6 sm:px-6">{[0, 1, 2].map(index => <div key={index} className="space-y-3 border-b border-border pb-5">
      <div className="flex justify-between gap-4"><Bar width="w-2/5" height="h-4"/><Bar width="w-1/5"/></div>
      <Bar width={index === 1 ? "w-4/5" : "w-full"}/><Bar width="w-3/5"/>
    </div>)}</div>
  </div>;
}

export function InquiryTableSkeleton() {
  return <div role="status" aria-label="Loading inquiries" className="mt-6 animate-pulse motion-reduce:animate-none">
    <span className="sr-only">Loading inquiries</span>
    <div className="h-10"/><div className="mt-3 overflow-hidden border border-border">
      <div className="grid grid-cols-[32px_1fr_1fr_2fr_1fr] gap-4 border-b border-border px-4 py-3"><Bar width="w-4"/>{[0, 1, 2, 3].map(index => <Bar key={index} width="w-3/4"/>)}</div>
      {[0, 1, 2, 3, 4].map(index => <div key={index} className="grid grid-cols-[32px_1fr_1fr_2fr_1fr] gap-4 border-b border-border px-4 py-4 last:border-b-0"><Bar width="w-4" height="h-4"/><Bar width="w-4/5"/><Bar width="w-3/4"/><Bar width={index % 2 ? "w-4/5" : "w-2/3"}/><Bar width="w-2/3"/></div>)}
    </div>
  </div>;
}

export function InquiryThreadSkeleton() {
  return <div role="status" aria-label="Loading inquiry thread" className="mt-5 animate-pulse motion-reduce:animate-none">
    <span className="sr-only">Loading inquiry thread</span>
    <div className="space-y-4 border-b border-border pb-6"><Bar width="w-24"/><Bar width="w-2/3" height="h-6"/><Bar width="w-1/3"/></div>
    {[0, 1].map(index => <div key={index} className="space-y-4 border-b border-border py-7"><div className="flex justify-between"><Bar width="w-1/4"/><Bar width="w-1/5"/></div><Bar width="w-full"/><Bar width="w-4/5"/></div>)}
  </div>;
}
