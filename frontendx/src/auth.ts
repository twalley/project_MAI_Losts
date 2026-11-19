export const DEMO_LOGIN_CODE = "123456";
export const CODE_LIFETIME_MS = 5 * 60 * 1000;
export const RESEND_DELAY_MS = 30 * 1000;

export function isMaiEmail(email: string): boolean {
  return (
    email.trim().length <= 100 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@mai\.education$/i.test(email.trim())
  );
}
