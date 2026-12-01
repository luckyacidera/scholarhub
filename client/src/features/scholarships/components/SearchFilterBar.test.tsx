// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useState } from "react";
import { SearchFilterBar } from "./SearchFilterBar";

afterEach(() => { cleanup(); vi.useRealTimers(); });

function Example() {
  const [search, setSearch] = useState("");
  const [showMismatches, setShowMismatches] = useState(false);
  const [deadline, setDeadline] = useState<"all" | "week" | "month" | "later" | "unconfirmed">("all");
  const [provider, setProvider] = useState<"all" | "dost" | "ched" | "unifast" | "owwa" | "university" | "foundation">("all");
  const [region, setRegion] = useState("all"), [course, setCourse] = useState("all"), [year, setYear] = useState("all");
  return <SearchFilterBar search={search} onSearchChange={setSearch} showMismatches={showMismatches} onShowMismatchesChange={setShowMismatches} deadline={deadline} onDeadlineChange={setDeadline} provider={provider} onProviderChange={setProvider} region={region} onRegionChange={setRegion} course={course} onCourseChange={setCourse} year={year} onYearChange={setYear}/>;
}

it("keeps search and mismatch filtering controlled while the mobile sheet closes with motion", () => {
  vi.useFakeTimers();
  render(<Example/>);
  fireEvent.change(screen.getByRole("textbox", { name: "Search scholarships" }), { target: { value: "DOST" } });
  expect((screen.getByRole("textbox", { name: "Search scholarships" }) as HTMLInputElement).value).toBe("DOST");
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  const sheet = screen.getByRole("dialog", { name: "Filters" });
  fireEvent.click(screen.getByRole("checkbox", { name: "Show programs with profile mismatches" }));
  expect((screen.getByRole("checkbox", { name: "Show programs with profile mismatches" }) as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByRole("radio", { name: "Next 7 days" }));
  expect((screen.getByRole("radio", { name: "Next 7 days" }) as HTMLInputElement).checked).toBe(true);
  fireEvent.change(screen.getByRole("combobox", { name: "Provider" }), { target: { value: "dost" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Region of study" }), { target: { value: "ncr" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Course" }), { target: { value: "stem" } });
  fireEvent.change(screen.getByRole("combobox", { name: "College year" }), { target: { value: "3" } });
  expect((screen.getByRole("combobox", { name: "Provider" }) as HTMLSelectElement).value).toBe("dost");
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(sheet.className).toContain("filter-sheet--closing");
  act(() => vi.advanceTimersByTime(280));
  expect(screen.queryByRole("dialog", { name: "Filters" })).toBeNull();
});
