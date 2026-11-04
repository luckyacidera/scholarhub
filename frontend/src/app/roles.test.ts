import { describe, expect, it } from "vitest";
import { canVisit, roleHome, workspaceRole } from "./roles";
describe("workspace roles", () => {
  it("fails closed for unassigned roles and gives legacy multi-role accounts one workspace", () => {
    expect(workspaceRole([])).toBeNull(); expect(workspaceRole(["Root"])).toBeNull();
    expect(workspaceRole(["Student", "Osas"])).toBe("Osas"); expect(workspaceRole(["Student", "Osas", "Admin"])).toBe("Admin");
  });
  it.each(["Student", "Osas", "Admin"] as const)("isolates every route for %s", role => {
    expect(canVisit(role, roleHome[role])).toBe(true);
    for (const other of ["Student", "Osas", "Admin"] as const) if (other !== role) expect(canVisit(role, roleHome[other])).toBe(false);
  });
  it("does not accept namespace lookalikes", () => {
    expect(canVisit("Student", "/app-admin")).toBe(false); expect(canVisit("Osas", "/osas-admin")).toBe(false); expect(canVisit("Admin", "/administrator")).toBe(false);
  });
});
