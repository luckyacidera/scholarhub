export function postedAgo(value: string | null | undefined, now = Date.now()): string | null {
  if (!value) return null;
  const elapsed = Math.max(0, now - Date.parse(value));
  if (!Number.isFinite(elapsed)) return null;
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Just posted";
  if (minutes < 60) return `${minutes}min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}yr ago`;
}
