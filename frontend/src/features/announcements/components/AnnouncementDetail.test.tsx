// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnnouncementDetail } from "./AnnouncementDetail";
import { apiRequest } from "../../../lib/api/client";
import type { AnnouncementThread, AnnouncementMessage } from "../types";
vi.mock("../../../app/AuthProvider",()=>({useAuth:()=>({user:{id:"student",authenticated:true}})}));
vi.mock("../../../lib/api/client",()=>({apiRequest:vi.fn()}));
afterEach(()=>{cleanup();vi.clearAllMocks();vi.unstubAllGlobals();});
const thread:AnnouncementThread={id:"program",name:"College scholarship",applicationsOpenAt:"2026-11-01T00:00:00Z",deadlineAt:"2026-11-20T15:59:00Z",announcementCount:2,latestTitle:"Office hours",latestPublishedAt:"2026-11-03T08:00:00Z"};
const messages:AnnouncementMessage[]=[{id:"new",title:"Office hours",provider:"OSAS",body:"Visit the office in the morning.",officialUrl:"https://example.invalid/hours",publishedAt:"2026-11-03T08:00:00Z",likeCount:0,likedByMe:false},{id:"old",title:"Enrollment documents",provider:"OSAS",body:"Request a certificate from the registrar.",officialUrl:"https://example.invalid/registrar",publishedAt:"2026-11-02T08:00:00Z",likeCount:0,likedByMe:false}];
function mount(){const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});render(<QueryClientProvider client={client}><AnnouncementDetail thread={thread} showBack={false} onBack={()=>{}}/></QueryClientProvider>);return client;}
describe("announcement threads",()=>{
  it("shows chronological messages and dates without the old detail blocks, persists likes, and searches within the thread",async()=>{
    let liked=false;
    vi.stubGlobal("requestAnimationFrame",(callback:FrameRequestCallback)=>setTimeout(()=>callback(0),0));
    vi.mocked(apiRequest).mockImplementation(async(path,options)=>{
      if(options?.method==="PUT"){liked=JSON.parse(String(options.body)).liked;return {likeCount:liked?1:0,likedByMe:liked} as never;}
      const search=new URL(path,"http://test").searchParams.get("search")??"";
      const items=messages.filter(message=>`${message.title} ${message.body}`.toLowerCase().includes(search.toLowerCase())).map(message=>message.id==="old"?{...message,likedByMe:liked,likeCount:liked?1:0}:message);
      return {items,total:items.length,page:1,pageSize:20} as never;
    });
    const client=mount();
    const oldest=await screen.findByRole("article",{name:"Enrollment documents"});
    expect(screen.getByRole("heading",{name:"College scholarship"})).toBeTruthy();expect(screen.getByText("Applications open")).toBeTruthy();expect(screen.getByText("Deadline")).toBeTruthy();
    expect(screen.queryByText("Notice details")).toBeNull();expect(screen.queryByText("What to confirm")).toBeNull();expect(screen.queryByText("Suggested next steps")).toBeNull();
    expect(screen.getAllByRole("article").map(node=>node.getAttribute("aria-label"))).toEqual(["Enrollment documents","Office hours"]);
    fireEvent.click(within(oldest).getByRole("button",{name:"Like announcement: Enrollment documents"}));
    await waitFor(()=>expect(apiRequest).toHaveBeenCalledWith("/announcements/old/like",{method:"PUT",body:JSON.stringify({liked:true})}));
    await within(oldest).findByRole("button",{name:"Unlike announcement: Enrollment documents"});
    await client.invalidateQueries({queryKey:["announcements","thread"]});
    expect(await within(oldest).findByLabelText("1 likes")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",{name:"Search this thread"}));
    fireEvent.change(screen.getByRole("textbox",{name:"Search announcements in this scholarship"}),{target:{value:"registrar"}});
    await waitFor(()=>expect(screen.queryByRole("article",{name:"Office hours"})).toBeNull());
    expect(await screen.findByRole("article",{name:"Enrollment documents"})).toBeTruthy();
  });
  it("rolls back a failed like without removing another message’s successful like",async()=>{
    let rejectFirst:((reason:Error)=>void)|undefined;
    const blocked=new Promise<never>((_resolve,reject)=>{rejectFirst=reject;});
    vi.mocked(apiRequest).mockImplementation(async(path,options)=>{
      if(options?.method==="PUT"){if(path.includes("/old/"))return blocked;return {likeCount:1,likedByMe:true} as never;}
      return {items:messages,total:2,page:1,pageSize:20} as never;
    });
    mount();const old=await screen.findByRole("article",{name:"Enrollment documents"});const newer=screen.getByRole("article",{name:"Office hours"});
    fireEvent.click(within(old).getByRole("button",{name:"Like announcement: Enrollment documents"}));
    fireEvent.click(within(newer).getByRole("button",{name:"Like announcement: Office hours"}));
    await within(newer).findByRole("button",{name:"Unlike announcement: Office hours"});
    rejectFirst?.(new Error("Network unavailable"));
    await within(old).findByRole("alert");
    expect(within(old).getByRole("button",{name:"Like announcement: Enrollment documents"})).toBeTruthy();
    expect(within(newer).getByRole("button",{name:"Unlike announcement: Office hours"})).toBeTruthy();
  });
});
