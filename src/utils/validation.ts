const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9]/;

export function validateName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Name is required.';
  }
  if (trimmed.length < 20) {
    return `Name must be at least 20 characters (${trimmed.length}/20).`;
  }
  if (trimmed.length > 60) {
    return `Name must not exceed 60 characters (${trimmed.length}/60).`;
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateAddress(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Address is required.';
  }
  if (trimmed.length > 400) {
    return `Address must not exceed 400 characters (${trimmed.length}/400).`;
  }
  return null;
}

export function validatePassword(value: string, label = 'Password'): string | null {
  if (!value) {
    return `${label} is required.`;
  }
  if (value.length < 8 || value.length > 16) {
    return `${label} must be between 8 and 16 characters.`;
  }
  if (!UPPERCASE_REGEX.test(value)) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!SPECIAL_CHAR_REGEX.test(value)) {
    return `${label} must include at least one special character (e.g. @, #, !, $).`;
  }
  return null;
}

export function validateRating(value: number): string | null {
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return 'Rating must be an integer between 1 and 5.';
  }
  return null;
}

export function formatRoleLabel(role: string): string {
  if (role === 'admin') return 'System Administrator';
  if (role === 'store_owner') return 'Store Owner';
  return 'Normal User';
}
