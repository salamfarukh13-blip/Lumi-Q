
"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";

import {
  loginUser,
  registerUser,
  getCurrentUser,
  updateProfile,
  type User,
  type LoginData,
  type RegisterData,
  type UpdateProfileData,
} from "../lib/auth";

import {
  saveSession,
  getSession,
  clearSession,
} from "../lib/session";

// ==========================================
// 1. CONTEXT TYPE
// ==========================================

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (data: LoginData) => Promise<void>;

  register: (data: RegisterData) => Promise<void>;

  logout: () => void;

  editProfile: (
    data: UpdateProfileData
  ) => Promise<void>;

  refreshUser: () => Promise<void>;
}

// ==========================================
// 2. CREATE CONTEXT
// ==========================================

const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);

// ==========================================
// 3. AUTH PROVIDER
// ==========================================

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);

  const [token, setToken] = useState<string | null>(
    null
  );

  const [isLoading, setIsLoading] = useState(true);

  // Prevent older requests from restoring
  // a session after logout or account changes.
  const requestVersion = useRef(0);

  // ========================================
  // 4. RESTORE SESSION ON PAGE LOAD
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const version = ++requestVersion.current;

    async function initializeAuth() {
      const storedToken = getSession();

      try {
        if (!storedToken) {
          return;
        }

        const response = await getCurrentUser(
          storedToken
        );

        if (
          !cancelled &&
          version === requestVersion.current
        ) {
          setToken(storedToken);
          setUser(response.user);
        }
      } catch {
        if (
          !cancelled &&
          version === requestVersion.current
        ) {
          clearSession();
          setToken(null);
          setUser(null);
        }
      } finally {
        if (
          !cancelled &&
          version === requestVersion.current
        ) {
          setIsLoading(false);
        }
      }
    }

    void initializeAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // 5. LOGIN
  // ========================================

  async function login(
    data: LoginData
  ): Promise<void> {
    const version = ++requestVersion.current;

    setIsLoading(true);

    try {
      const response = await loginUser(data);

      if (version !== requestVersion.current) {
        return;
      }

      saveSession(response.access_token);

      setToken(response.access_token);

      setUser(response.user);
    } finally {
      if (version === requestVersion.current) {
        setIsLoading(false);
      }
    }
  }

  // ========================================
  // 6. REGISTER
  // ========================================

  async function register(
    data: RegisterData
  ): Promise<void> {
    const version = ++requestVersion.current;

    setIsLoading(true);

    try {
      const response = await registerUser(data);

      if (version !== requestVersion.current) {
        return;
      }

      saveSession(response.access_token);

      setToken(response.access_token);

      setUser(response.user);
    } finally {
      if (version === requestVersion.current) {
        setIsLoading(false);
      }
    }
  }

  // ========================================
  // 7. LOGOUT
  // ========================================

  function logout(): void {
    requestVersion.current += 1;

    clearSession();

    setToken(null);

    setUser(null);

    setIsLoading(false);
  }

  // ========================================
  // 8. UPDATE PROFILE
  // ========================================

  async function editProfile(
    data: UpdateProfileData
  ): Promise<void> {
    if (!token) {
      throw new Error("Please log in first.");
    }

    const version = requestVersion.current;

    const response = await updateProfile(
      token,
      data
    );

    if (version === requestVersion.current) {
      setUser(response.user);
    }
  }

  // ========================================
  // 9. REFRESH USER INFORMATION
  // ========================================

  async function refreshUser(): Promise<void> {
    if (!token) return;

    const version = requestVersion.current;

    const response = await getCurrentUser(token);

    if (version === requestVersion.current) {
      setUser(response.user);
    }
  }

  // ========================================
  // 10. PROVIDE GLOBAL AUTH STATE
  // ========================================

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        register,
        logout,
        editProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ==========================================
// 11. CUSTOM AUTHENTICATION HOOK
// ==========================================

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}
