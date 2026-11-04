// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { apiRequest } from "../../../lib/api/client";
import { sampleScholarships } from "../data/sample-scholarships";
import { useScholarships } from "./use-scholarships";
vi.mock("../../../lib/api/client", () => ({ apiRequest: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const entries = Array.from({length:23},(_,index)=>({...sampleScholarships[0]!,id:`program-${index}`}));
const wrapper = () => { const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}});return ({children}:{children:ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>; };
describe("infinite scholarship loading",()=>{
  it("loads small pages, prevents concurrent duplicate requests, and deduplicates overlapping records",async()=>{
    let release: (()=>void) | undefined;const blocked=new Promise<void>(resolve=>{release=resolve;});
    vi.mocked(apiRequest).mockImplementation(async path=>{
      const number=Number(new URL(path,"http://test").searchParams.get("page"));
      if(number===2)await blocked;
      return {items:number===1?entries.slice(0,12):entries.slice(11),page:number,pageSize:12,total:23} as never;
    });
    const {result}=renderHook(()=>useScholarships({search:"",provider:"all"}),{wrapper:wrapper()});
    await waitFor(()=>expect(result.current.data).toHaveLength(12));
    act(()=>{void result.current.loadMore();void result.current.loadMore();void result.current.loadMore();});
    await waitFor(()=>expect(apiRequest).toHaveBeenCalledTimes(2));
    expect(result.current.isFetchingNextPage).toBe(true);
    act(()=>release?.());
    await waitFor(()=>expect(result.current.data).toHaveLength(23));
    expect(result.current.hasNextPage).toBe(false);
    expect(new Set(result.current.data?.map(s=>s.id)).size).toBe(23);
  });
  it("preserves the first page on a later error and allows a manual retry",async()=>{
    let fail=true;
    vi.mocked(apiRequest).mockImplementation(async path=>{
      const number=Number(new URL(path,"http://test").searchParams.get("page"));
      if(number===2&&fail)throw new Error("Connection lost");
      return {items:number===1?entries.slice(0,12):entries.slice(12),page:number,pageSize:12,total:23} as never;
    });
    const {result}=renderHook(()=>useScholarships({search:"",provider:"all"}),{wrapper:wrapper()});
    await waitFor(()=>expect(result.current.data).toHaveLength(12));
    act(()=>{void result.current.loadMore();});
    await waitFor(()=>expect(result.current.isFetchNextPageError).toBe(true),{timeout:3000});
    expect(result.current.status).toBe("success");expect(result.current.data).toHaveLength(12);
    fail=false;act(()=>{void result.current.loadMore();});
    await waitFor(()=>expect(result.current.data).toHaveLength(23));
  });
  it("resets pagination when a debounced search changes and passes cancellation signals",async()=>{
    vi.mocked(apiRequest).mockImplementation(async path=>({items:path.includes("search=SM")?[{...entries[0]!,name:"SM college"}]:entries.slice(0,12),page:1,pageSize:12,total:path.includes("search=SM")?1:23}) as never);
    const {result,rerender}=renderHook(({search})=>useScholarships({search,provider:"all"}),{initialProps:{search:""},wrapper:wrapper()});
    await waitFor(()=>expect(result.current.data).toHaveLength(12));rerender({search:"SM"});
    await waitFor(()=>expect(result.current.data?.[0]?.name).toBe("SM college"));
    expect(result.current.hasNextPage).toBe(false);
    expect(vi.mocked(apiRequest).mock.calls.every(([,options])=>options?.signal instanceof AbortSignal)).toBe(true);
  });
});
