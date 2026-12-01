export function notificationDestination(path: string | null): string {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return "/app/notifications";
  const pathname = path.split("?")[0] ?? "";
  if (pathname === "/app/tracked" || pathname === "/app/questions" || pathname === "/announcements" || pathname === "/scholarships" ||
      /^\/app\/questions\/[^/?#]+$/.test(pathname)) return path;
  return "/app/notifications";
}
