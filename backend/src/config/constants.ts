// All the "magic numbers" live here so they are easy to find and change.

export const ACCESS_TOKEN_MINUTES = 15;
export const REFRESH_TOKEN_DAYS = 7;

// How long each email link stays valid
export const EMAIL_VERIFY_HOURS = 24;
export const INVITE_HOURS = 24 * 7;
export const PASSWORD_RESET_HOURS = 1;

// If an old refresh token is used again within this many seconds,
// we think it is just two browser tabs racing, not a thief.
export const REFRESH_GRACE_SECONDS = 10;

// The homework reminder goes out the day before the due date at this hour (UTC).
// 12:00 UTC is about 5:30 PM in India.
export const REMINDER_HOUR_UTC = 12;
