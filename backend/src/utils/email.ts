// "  Rahul@Gmail.com " and "rahul@gmail.com" must be the same person.
export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
