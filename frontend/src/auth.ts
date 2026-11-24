export function isMaiEmail(email: string): boolean {
  return (
    email.trim().length <= 100 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@mai\.education$/i.test(email.trim())
  );
}
