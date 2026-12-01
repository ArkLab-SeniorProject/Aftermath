import { createContext } from 'react';

export type User = {
  id: string;
  username?: string | null;
  email: string;
  firstName?: string | null;
  phoneNumber?: string | null;
  role: 'user' | 'admin';
  createdAt?: string | null;
  updatedAt?: string | null;
};

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  initializing: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (
    email: string,
    firstName: string,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateUserProfile: (updates: Partial<User>) => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
