/**
 * Temporary password login (until SMS OTP is live in production).
 * Switch off without code changes by setting VITE_ENABLE_PASSWORD_LOGIN=false
 * in the frontend environment and redeploying.
 */
export const PASSWORD_LOGIN_ENABLED = import.meta.env.VITE_ENABLE_PASSWORD_LOGIN !== 'false';
