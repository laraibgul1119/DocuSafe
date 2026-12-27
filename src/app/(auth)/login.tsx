import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLockup } from '@/components/brand/logo';
import { DecorativeSeal } from '@/components/brand/seals';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { Radius } from '@/constants/theme';
import { DEMO_ACCOUNT, useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { successHaptic } from '@/lib/haptics';

export default function LoginScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const finish = (nextEmail: string) => {
    successHaptic();
    signIn(nextEmail);
    router.replace('/');
  };

  const submit = () => {
    Keyboard.dismiss();
    const nextErrors: typeof errors = {};

    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter the email address linked to your vault.';
    }
    if (password.length < 6) {
      nextErrors.password = 'Use at least 6 characters for the demo password.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    finish(email.trim());
  };

  const openDemo = () => {
    finish(DEMO_ACCOUNT.email);
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.scrollContent}>
        <LinearGradient
          colors={[theme.hero, theme.heroDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <DecorativeSeal size={300} style={styles.heroSeal} opacity={0.14} />

          <SafeAreaView edges={['top']}>
            <View style={styles.heroInner}>
              <View style={styles.topRow}>
                <BrandLockup inverse />
                <View style={styles.privateChip}>
                  <Icon name="lock-closed" size={11} color={theme.onHeroMuted} />
                  <AppText variant="label" color={theme.onHeroMuted} style={styles.privateText}>
                    On device
                  </AppText>
                </View>
              </View>

              <View style={styles.heroCopy}>
                <AppText variant="label" color={theme.onHeroMuted}>
                  Personal document vault
                </AppText>
                <AppText variant="display" color={theme.onHero} style={styles.headline}>
                  Nothing important slips your mind.
                </AppText>
                <AppText variant="body" color={theme.onHeroMuted} style={styles.subcopy}>
                  Keep passports, licences and insurance dates in one calm place. DocuSafe reminds
                  you before they expire.
                </AppText>
              </View>

              <View style={styles.promiseRow}>
                {[
                  { icon: 'phone-portrait-outline' as const, label: 'On this phone' },
                  { icon: 'cloud-offline-outline' as const, label: 'No cloud' },
                  { icon: 'notifications-outline' as const, label: '90 · 30 · 7 days' },
                ].map((item) => (
                  <View key={item.label} style={styles.promise}>
                    <Icon name={item.icon} size={14} color={theme.onHeroMuted} />
                    <AppText variant="caption" color={theme.onHeroMuted}>
                      {item.label}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.background,
              paddingBottom: insets.bottom + 28,
            },
          ]}>
          <View style={styles.sheetInner}>
            <View style={styles.formHeading}>
              <AppText variant="title">Welcome back</AppText>
              <AppText variant="bodySmall" tone="textSecondary">
                Sign in to open your private document vault.
              </AppText>
            </View>

            <View style={styles.form}>
              <TextField
                label="Email address"
                icon="mail-outline"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (errors.email) setErrors((current) => ({ ...current, email: undefined }));
                }}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="next"
                error={errors.email}
              />

              <TextField
                label="Password"
                icon="lock-closed-outline"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  if (errors.password) setErrors((current) => ({ ...current, password: undefined }));
                }}
                placeholder="Your password"
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
                returnKeyType="go"
                onSubmitEditing={submit}
                error={errors.password}
                helper="Any 6+ character password works in this demo."
              />

              <Button label="Sign in" icon="arrow-forward" onPress={submit} />

              <View style={styles.dividerRow}>
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
                <AppText variant="label" tone="textMuted">
                  or
                </AppText>
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
              </View>

              <Button
                label="Create an account"
                variant="outline"
                icon="person-add-outline"
                iconPosition="left"
                onPress={() => router.push('/(auth)/signup')}
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Continue with demo account"
                onPress={openDemo}
                style={({ pressed }) => [
                  styles.demo,
                  { backgroundColor: theme.neutralSoft },
                  pressed && styles.pressed,
                ]}>
                <View style={[styles.demoIcon, { backgroundColor: theme.surface }]}>
                  <Icon name="sparkles-outline" size={17} color={theme.accent} />
                </View>
                <View style={styles.demoCopy}>
                  <AppText variant="captionStrong">Continue with demo account</AppText>
                  <AppText variant="bodySmall" tone="textSecondary">
                    Pre-loaded with a few sample documents.
                  </AppText>
                </View>
                <Icon name="arrow-forward" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.privacyNote}>
              <Icon name="shield-checkmark-outline" size={16} color={theme.green} />
              <AppText variant="bodySmall" tone="textSecondary" style={styles.privacyCopy}>
                Your records and document photos stay on this device. Nothing is uploaded.
              </AppText>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    overflow: 'hidden',
  },
  heroSeal: {
    position: 'absolute',
    right: -102,
    top: -68,
  },
  heroInner: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 48,
    gap: 34,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  privateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(247,244,232,0.2)',
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  privateText: {
    fontSize: 10,
  },
  heroCopy: {
    gap: 10,
  },
  headline: {
    maxWidth: 360,
  },
  subcopy: {
    maxWidth: 380,
    fontSize: 14,
    lineHeight: 21,
  },
  promiseRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
  },
  promise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sheet: {
    marginTop: -30,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  sheetInner: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 26,
    gap: 22,
  },
  formHeading: {
    gap: 4,
  },
  form: {
    gap: 16,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 2,
  },
  divider: {
    flex: 1,
    height: 1,
  },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: Radius.md,
    padding: 13,
  },
  demoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoCopy: {
    flex: 1,
    gap: 1,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingTop: 2,
  },
  privacyCopy: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
