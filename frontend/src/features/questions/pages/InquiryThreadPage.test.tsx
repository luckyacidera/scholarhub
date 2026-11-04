// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { InquiryThreadPage } from "./InquiryThreadPage";
import { apiRequest } from "../../../lib/api/client";
vi.mock("../../../lib/api/client", async original => ({ ...await original<typeof import("../../../lib/api/client")>(), apiRequest: vi.fn() }));
afterEach(()=>{cleanup();vi.clearAllMocks();});
it.each([false,true])("allows continued replies after the first office response (officer=%s)", async officer=>{
  const items: unknown[]=[];
  const endpoint=officer ? "/osas/questions/q1" : "/questions/q1";
  vi.mocked(apiRequest).mockImplementation(async (path,options)=>{
    if(options?.method === "POST") { items.push({id:"reply1",body:"Thanks, I have the certificate.",isOfficer:officer,createdAtUtc:"2026-11-03T02:00:00Z"});return items[0] as never; }
    if(path.includes("/messages"))return {items:[...items],page:1,pageSize:30,total:items.length} as never;
    return {id:"q1",subject:"Required documents",scholarshipName:"TES",message:"Which certificate is required?",status:"Answered",reply:"Please request an enrollment certificate.",createdAtUtc:"2026-11-03T00:00:00Z",repliedAtUtc:"2026-11-03T01:00:00Z"} as never;
  });
  render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><MemoryRouter initialEntries={["/thread/q1"]}><Routes><Route path="/thread/:id" element={<InquiryThreadPage officer={officer}/>}/></Routes></MemoryRouter></QueryClientProvider>);
  const field=await screen.findByRole("textbox",{name:officer?"Office response":"Your reply"});
  expect(screen.getByText("Please request an enrollment certificate.")).toBeTruthy();
  const officeMessage=within(screen.getByRole("region",{name:"Scholarship office response"})).getByRole("button");
  expect(within(screen.getByRole("region",{name:"Scholarship office response"})).queryByText(/9:00 AM/)).toBeNull();
  fireEvent.click(officeMessage);
  expect(within(screen.getByRole("region",{name:"Scholarship office response"})).getByText(/Nov 3, 2026.*9:00 AM/)).toBeTruthy();
  fireEvent.click(officeMessage);
  expect(within(screen.getByRole("region",{name:"Scholarship office response"})).queryByText(/9:00 AM/)).toBeNull();
  field.textContent="Thanks, I have the certificate.";
  fireEvent.input(field);
  fireEvent.click(screen.getByRole("button",{name:"Send reply"}));
  await waitFor(()=>expect(apiRequest).toHaveBeenCalledWith(`${endpoint}/messages`,{method:"POST",body:JSON.stringify({reply:"Thanks, I have the certificate."})}));
  expect(await screen.findByText("Thanks, I have the certificate.")).toBeTruthy();
  expect(field.textContent).toBe("");
});
