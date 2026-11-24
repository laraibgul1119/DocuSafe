import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type AuthUser = {
  name: string;
  email: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  signIn: (email: string) => void;
  signUp: (name: string, email: string) => void;
  signOut: () => void;
};

const DEMO_EMAIL = 'laraib@docusafe.app';
const DEMO_NAME = 'Laraib Gulzar';

const AuthContext = createContext<AuthContextValue | null>(null);

function displayNameFromEmail(email: string): string {
  const localPart = email.split('@')[0] ?? '';
  const words = localPart.replace(/[._-]+/g, ' ').trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return 'Document owner';

  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      signIn: (email: string) => {
        const normalized = email.trim().toLowerCase();
        setUser({
          name: normalized === DEMO_EMAIL ? DEMO_NAME : displayNameFromEmail(normalized),
          email: normalized === DEMO_EMAIL ? DEMO_EMAIL : normalized,
        });
      },
      signUp: (name: string, email: string) => {
        setUser({
          name: name.trim() || displayNameFromEmail(email),
          email: email.trim().toLowerCase(),
        });
      },
      signOut: () => setUser(null),
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export const DEMO_ACCOUNT = {
  email: DEMO_EMAIL,
  password: 'docusafe',
  name: DEMO_NAME,
};
