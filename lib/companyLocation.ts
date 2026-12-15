/** Short location such as "Harohalli Industrial Area" from a full address. */
export function shortLocation(address: string): string {
  const parts = address.split(',').map((part) => part.trim()).filter(Boolean);
  return parts.slice(0, 2).join(', ') || address;
}
