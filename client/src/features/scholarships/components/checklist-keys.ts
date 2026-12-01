/** Keep legacy document keys to retain existing account progress. */
export function requirementKey(item: string): string {
  return item;
}

/** Prefix eligibility responses so they cannot collide with document checks. */
export function eligibilityKey(item: string): string {
  return `eligibility:${item}`;
}
