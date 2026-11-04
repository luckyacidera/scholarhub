export type WorkspaceRole = "Student" | "Osas" | "Admin";
export function workspaceRole(roles: readonly string[]): WorkspaceRole | null {
  return roles.includes("Admin") ? "Admin" : roles.includes("Osas") ? "Osas" : roles.includes("Student") ? "Student" : null;
}
export const roleHome: Record<WorkspaceRole, string> = { Student: "/app", Osas: "/osas", Admin: "/admin" };
export function canVisit(role: WorkspaceRole, path: string): boolean {
  if (role === "Admin") return path === "/admin" || path.startsWith("/admin/");
  if (role === "Osas") return path === "/osas" || path.startsWith("/osas/");
  return path === "/app" || path.startsWith("/app/") || ["/scholarships", "/announcements", "/eligibility", "/guides"].includes(path);
}
