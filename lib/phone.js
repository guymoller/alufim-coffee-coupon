export function normalizeIsraeliPhoneNumber(value) {
  const digits = String(value || "").replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  if (digits.startsWith("00972")) {
    return `0${digits.slice(5)}`;
  }

  if (digits.startsWith("972")) {
    return `0${digits.slice(3)}`;
  }

  return digits;
}
