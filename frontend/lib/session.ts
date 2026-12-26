
const SESSION_KEY = "lumiq_access_token";

// ==========================================
// SAVE SESSION
// ==========================================

export function saveSession(token: string): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(SESSION_KEY, token);
  } catch {
    // Authentication can continue in memory
    // if browser storage is unavailable.
  }
}

// ==========================================
// GET EXISTING SESSION
// ==========================================

export function getSession(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

// ==========================================
// REMOVE SESSION
// ==========================================

export function clearSession(): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Browser storage may be unavailable.
  }
}
