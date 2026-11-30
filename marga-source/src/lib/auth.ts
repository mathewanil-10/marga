export interface MargaUser {
  user_id: string;
  name: string;
  email: string;
  travel_preferences?: {
    priority: "cheapest" | "fastest" | "balanced";
    preferred_mode?: string;
  };
}

export function getStoredUser(): MargaUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("marga_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: MargaUser | null) {
  if (typeof window === "undefined") return;
  if (user) {
    localStorage.setItem("marga_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("marga_user");
  }
  window.dispatchEvent(new Event("marga:auth-change"));
}

export function signOutUser() {
  setStoredUser(null);
}
