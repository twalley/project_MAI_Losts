export function normalizePhone(value: string): string {
  const phone = value.trim();
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (
    !/^\+?[\d\s()\-]+$/.test(phone) ||
    digits.length < 10 ||
    digits.length > 15
  )
    throw new Error("Проверьте телефон: от 10 до 15 цифр");
  return `${phone.startsWith("+") ? "+" : ""}${digits}`;
}

export function normalizeTelegram(value: string): string {
  const username = value
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?t\.me\//i, "")
    .replace(/^@/, "")
    .replace(/\/$/, "");
  if (username && !/^[A-Za-z0-9_]{1,32}$/.test(username))
    throw new Error(
      "Проверьте Telegram: username до 32 символов: латинские буквы, цифры и подчёркивания",
    );
  return username;
}
