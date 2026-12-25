const USERNAME_PATTERN = /^[a-z0-9_-]{3,20}$/;

// Returns the cleaned username, or null if it isn't allowed
export function parseUsername(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const cleanedInput = input.trim().toLowerCase()
  if (!USERNAME_PATTERN.test(cleanedInput)) return null;
  return cleanedInput;
}
