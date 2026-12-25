import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import {
  SETTING_SIGNED_IN_EMAIL,
  SETTING_SIGNED_IN_NAME,
  getSetting,
  setSetting,
} from '@/data/database';
import { useTheme } from '@/hooks/use-theme';
import { nameFromEmail } from '@/lib/name';

export type AuthUser = {
  email: string;
  name: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  signIn: (email: string) => void;
  signUp: (name: string, email: string) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Local account session. There is no server: signing in stores the e-mail and
 * name in the app's settings table (documentation section 9.2) and the next
 * launch restores them, so the user goes straight to the dashboard. Signing
 * out only clears the session — stored documents stay in the vault.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const email = getSetting(SETTING_SIGNED_IN_EMAIL);
      if (!email) return null;
      return { email, name: getSetting(SETTING_SIGNED_IN_NAME) || nameFromEmail(email) };
    } catch {
      // No session can be trusted if the settings table is unreadable.
      return null;
    }
  });
  // Set when a session write fails; the stored session stays untouched (9.7).
  const [storageError, setStorageError] = useState<string | null>(null);

  const value = useMemo<AuthContextValue>(() => {
    const writeSession = (next: AuthUser | null): boolean => {
      try {
        setSetting(SETTING_SIGNED_IN_EMAIL, next?.email ?? null);
        setSetting(SETTING_SIGNED_IN_NAME, next?.name ?? null);
        return true;
      } catch {
        // A settings write failure must never wipe an existing session.
        setStorageError('Your session could not be saved to this device.');
        return false;
      }
    };

    return {
      user,

      signIn: (email) => {
        const next = { email, name: nameFromEmail(email) };
        if (!writeSession(next)) return;
        setUser(next);
      },

      signUp: (name, email) => {
        const next = { email, name: name || nameFromEmail(email) };
        if (!writeSession(next)) return;
        setUser(next);
      },

      signOut: () => {
        if (!writeSession(null)) return;
        setUser(null);
      },
    };
  }, [user]);

  if (storageError) {
    return <StorageFallback message={storageError} onRetry={() => setStorageError(null)} />;
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Shown when the session cannot be written to settings: the previous session
 * stays untouched and the user can retry (documentation section 9.7).
 */
function StorageFallback({ message, onRetry }: { message: string; onRetry: () => void }) {
  const theme = useTheme();

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        padding: 28,
        backgroundColor: theme.background,
      }}>
      <Icon name="alert-circle-outline" size={44} color={theme.amber} />
      <AppText variant="displaySmall" style={{ textAlign: 'center' }}>
        Your account could not be saved
      </AppText>
      <AppText variant="body" tone="textSecondary" style={{ textAlign: 'center' }}>
        {message} The previous session is unchanged. Try again in a moment.
      </AppText>
      <Button label="Try again" icon="refresh" onPress={onRetry} />
    </View>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
