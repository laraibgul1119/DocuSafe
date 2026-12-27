import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/logo';
import { SealBadge } from '@/components/brand/seals';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { successHaptic } from '@/lib/haptics';

export default function SignUpScreen() {
  const theme = useTheme();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirm?: string;
  }>({});

  const submit = () => {
    Keyboard.dismiss();
    const nextErrors: typeof errors = {};

    if (!name.trim()) nextErrors.name = 'Add the name that should appear on your records.';
    if (!email.trim() || !email.includes('@')) nextErrors.email = 'Enter a valid email address.';
    if (password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    if (confirm !== password) nextErrors.confirm = 'The passwords do not match.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    successHaptic();
    signUp(name.trim(), email.trim());
    router.replace('/');
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.topRow}>
        <IconButton
          icon="chevron-back"
          accessibilityLabel="Back to sign in"
          onPress={() => router.back()}
        />
        <BrandLockup compact />
        <View style={styles.topSpacer} />
      </View>

      <View style={styles.hero}>
        <View style={styles.heroCopy}>
          <AppText variant="label" tone="textMuted">
            New private vault
          </AppText>
          <AppText variant="displaySmall" style={styles.headline}>
            Start with the papers that matter.
          </AppText>
          <AppText variant="body" tone="textSecondary">
            One account keeps every expiry date, reminder and document photo together on this
            device.
          </AppText>
        </View>
        <View style={styles.seal}>
          <SealBadge icon="shield-checkmark-outline" size={84} />
        </View>
      </View>

      <View
        style={[
          styles.formCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        <View style={styles.formHeading}>
          <AppText variant="heading">Create your account</AppText>
          <AppText variant="bodySmall" tone="textSecondary">
            This is a local account. No email is sent and nothing leaves the phone.
          </AppText>
        </View>

        <View style={styles.form}>
          <TextField
            label="Full name"
            icon="person-outline"
            value={name}
            onChangeText={(value) => {
              setName(value);
              if (errors.name) setErrors((current) => ({ ...current, name: undefined }));
            }}
            placeholder="Laraib Gulzar"
            autoCapitalize="words"
            autoComplete="name"
            error={errors.name}
          />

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
            placeholder="At least 8 characters"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            helper="Use a password you can remember. It stays on this device."
            error={errors.password}
          />

          <TextField
            label="Confirm password"
            icon="shield-checkmark-outline"
            value={confirm}
            onChangeText={(value) => {
              setConfirm(value);
              if (errors.confirm) setErrors((current) => ({ ...current, confirm: undefined }));
            }}
            placeholder="Repeat your password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            returnKeyType="go"
            onSubmitEditing={submit}
            error={errors.confirm}
          />

          <Button label="Create my vault" icon="arrow-forward" onPress={submit} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign in"
            onPress={() => router.replace('/(auth)/login')}
            style={({ pressed }) => [styles.signInRow, pressed && styles.pressed]}>
            <AppText variant="bodySmall" tone="textSecondary">
              Already have an account?
            </AppText>
            <AppText variant="captionStrong" color={theme.heroFg}>
              Sign in
            </AppText>
          </Pressable>
        </View>
      </View>

      <View style={styles.terms}>
        <Icon name="information-circle-outline" size={15} color={theme.textMuted} />
        <AppText variant="bodySmall" tone="textMuted" style={styles.termsCopy}>
          By continuing you agree to keep records you are allowed to store. DocuSafe is an offline
          academic project, not a legal identity service.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 18,
  },
  topSpacer: {
    width: 42,
    height: 42,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingBottom: 22,
  },
  heroCopy: {
    flex: 1,
    gap: 8,
  },
  headline: {
    maxWidth: 330,
  },
  seal: {
    marginTop: 8,
    marginRight: -6,
  },
  formCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 18,
  },
  formHeading: {
    gap: 4,
  },
  form: {
    gap: 15,
  },
  signInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 12,
  },
  pressed: {
    opacity: 0.6,
  },
  terms: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    paddingTop: 18,
    paddingHorizontal: 4,
  },
  termsCopy: {
    flex: 1,
  },
});
