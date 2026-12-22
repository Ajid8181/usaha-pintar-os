/**
 * Normalize Indonesian phone/WhatsApp numbers to international format without `+`:
 *   "0812-3456-7890" -> "6281234567890"
 *   "+62 812 3456 7890" -> "6281234567890"
 *   "6281234567890" -> "6281234567890"
 *   "" -> ""
 */
export function normalizeIndonesianPhone(input: string | null | undefined): string {
  const raw = (input ?? "").trim();
  if (!raw) return "";
  const digits = raw.replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function isValidIndonesianPhone(input: string | null | undefined): boolean {
  const normalized = normalizeIndonesianPhone(input);
  if (!normalized) return true; // optional field
  return /^628\d{7,12}$/.test(normalized) || /^62\d{8,13}$/.test(normalized);
}
