// src/store/auth.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// 1. Define the User type exactly as the backend returns it
export interface User {
  id: number;
  email: string;
  username: string; // <--- This fixes the "Property 'username' does not exist" error
  role: "USER" | "ADMIN" | string;
}

// 2. Define the Store actions
interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void; // <--- This fixes the "Property 'logout' does not exist" error
}

// 3. Create the store with Persistence (keeps you logged in after refresh)
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      
      // Action to log in
      setAuth: (token, user) => set({ token, user }),
      
      // Action to log out (renamed from clearAuth to match UserHome)
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: 'auth-storage', // The key name in localStorage
      storage: createJSONStorage(() => localStorage),
    }
  )
);