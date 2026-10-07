export function safeEventReturnPath(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;

  try {
    const url = new URL(value, "https://goarta.local");
    if (url.origin !== "https://goarta.local" || !/^\/events\/[a-z0-9-]+$/.test(url.pathname)) return null;

    const guestCount = url.searchParams.get("guests");
    const guests = guestCount === null ? null : Number(guestCount);
    return guests !== null && Number.isInteger(guests) && guests >= 1 && guests <= 8
      ? `${url.pathname}?guests=${guests}`
      : url.pathname;
  } catch {
    return null;
  }
}
