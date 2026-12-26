
import { apiRequest } from "./api";

// ==========================================
// 1. TYPE DEFINITIONS
// ==========================================

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string | null;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface ProfileResponse {
  user: User;
}

export interface UpdateProfileData {
  name: string;
}

// ==========================================
// 2. REGISTER USER
// ==========================================

export async function registerUser(
  data: RegisterData
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>(
    "/api/v1/auth/register",
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

// ==========================================
// 3. LOGIN USER
// ==========================================

export async function loginUser(
  data: LoginData
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>(
    "/api/v1/auth/login",
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

// ==========================================
// 4. GET AUTHENTICATED USER PROFILE
// ==========================================

export async function getCurrentUser(
  token: string
): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>(
    "/api/v1/auth/me",
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
}

// ==========================================
// 5. UPDATE USER PROFILE
// ==========================================

export async function updateProfile(
  token: string,
  data: UpdateProfileData
): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>(
    "/api/v1/auth/me",
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );
}
