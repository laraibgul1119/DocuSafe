import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { DocumentPreview } from '@/components/documents/document-preview';
import { ExpiryRing } from '@/components/documents/expiry-ring';
import { ReminderTimeline } from '@/components/documents/reminder-timeline';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { StatusPill } from '@/components/ui/status-pill';
import { Radius } from '@/constants/theme';
import { getCategory } from '@/data/categories';
import { useAuth } from '@/context/auth-context';
import { useDocuments } from '@/context/documents-context';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, getExpiryStatus } from '@/lib/dates';
import { successHaptic } from '@/lib/haptics';
import { resolveImagePath } from '@/lib/images';

export default function DocumentDetailsScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    documents,
    deleteDocument,
    notificationsEnabled,
    notificationPermission,
    refreshNotificationPermission,
  } = useDocuments();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const document = documents.find((item) => item.id === id);

  // Keep the reminder status honest after a return from the phone settings.
  useEffect(() => {
    void refreshNotificationPermission();
  }, [refreshNotificationPermission]);

  if (!document) {
    return (
      <Screen scroll edges={['top']}>
        <ScreenHeader title="Document" eyebrow="Not found" brand onBack={() => router.back()} onClose />
        <EmptyState
          icon="document-outline"
          title="This document is no longer here"
          description="It may have been deleted from this device. Head back to the dashboard to see the rest of your vault."
          actionLabel="Back to dashboard"
          onAction={() => router.dismissAll()}
        />
      </Screen>
    );
  }

  const category = getCategory(document.category);
  const status = getExpiryStatus(document.expiryDate);
  const documentRemindersOn = document.remindersEnabled !== false;
  const permissionGranted = notificationPermission === 'granted';
  const permissionBlocked = notificationPermission === 'denied';
  const remindersActive = notificationsEnabled && documentRemindersOn && permissionGranted;
  const reminderCaption = remindersActive
    ? 'Scheduled around this expiry date'
    : !notificationsEnabled
      ? 'Paused until notifications are on'
      : !documentRemindersOn
        ? 'Turned off for this record'
        : permissionBlocked
          ? 'Blocked by phone notification settings'
          : 'Waiting for notification permission';
  const reminderBody = remindersActive
    ? 'The app will notify you at the dates below.'
    : !notificationsEnabled
      ? 'Turn notifications back on to receive these reminders.'
      : !documentRemindersOn
        ? 'Reminders are switched off for this record. Turn them on from Edit.'
        : permissionBlocked
          ? 'Notifications are blocked on this phone. Allow them in settings to receive these reminders.'
          : 'Allow notifications when your phone asks to receive these reminders.';
  // The stored photo, rebuilt from its relative path; null when the file is
  // gone, so the screen can fall back to the record card or the empty state.
  const photoUri = document.imagePath ? resolveImagePath(document.imagePath) : null;

  return (
    <View style={[styles.wrap, { backgroundColor: theme.background }]}>
      <Screen scroll contentContainerStyle={styles.content}>
        <ScreenHeader
          title="Document"
          eyebrow={category.shortLabel}
          brand
          onBack={() => router.back()}
          onClose
          right={
            <IconButton
              icon="create-outline"
              accessibilityLabel="Edit document"
              onPress={() =>
                router.push({ pathname: '/add-document', params: { id: document.id } })
              }
            />
          }
        />

        <View
          style={[
            styles.heroCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.heroTop}>
            <View
              style={[
                styles.categoryChip,
                { backgroundColor: `${category.tint}18`, borderColor: `${category.tint}30` },
              ]}>
              <Icon name={category.icon} size={14} color={category.tint} />
              <AppText variant="captionStrong" color={category.tint}>
                {category.label}
              </AppText>
            </View>
            <StatusPill status={status.key} />
          </View>

          <AppText variant="displaySmall" numberOfLines={2}>
            {document.name}
          </AppText>

          <View style={styles.heroBottom}>
            <View style={styles.heroCopy}>
              <AppText variant="label" tone="textMuted">
                Expiry date
              </AppText>
              <AppText variant="heading">{formatDate(document.expiryDate, 'long')}</AppText>
              <AppText
                variant="bodySmall"
                color={
                  status.key === 'valid'
                    ? theme.green
                    : status.key === 'soon'
                      ? theme.amber
                      : theme.red
                }>
                {status.description}
              </AppText>
              <View style={styles.referenceRow}>
                <AppText variant="label" tone="textMuted">
                  Reference
                </AppText>
                <AppText variant="mono" tone="textSecondary">
                  {document.reference ?? 'DS-000000'}
                </AppText>
              </View>
            </View>

            <ExpiryRing
              daysLeft={status.daysLeft}
              status={status.key}
              size={122}
              strokeWidth={8}
            />
          </View>
        </View>

        {photoUri ? (
          <View style={styles.section}>
            <SectionHeading title="Document photo" caption="Stored on this device" />
            <View
              style={[
                styles.photoFrame,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Image
                source={{ uri: photoUri }}
                style={styles.photo}
                contentFit="contain"
                transition={150}
                accessibilityLabel={`Photo of ${document.name}`}
              />
            </View>
          </View>
        ) : document.imageAttached ? (
          <View style={styles.section}>
            <SectionHeading title="Document photo" caption="Stored on this device" />
            <DocumentPreview document={document} holder={user?.name ?? 'Document owner'} />
          </View>
        ) : (
          <View style={styles.section}>
            <SectionHeading title="Document photo" caption="Not attached" />
            <View
              style={[
                styles.missingPhoto,
                { borderColor: theme.borderStrong, backgroundColor: theme.surface },
              ]}>
              <View style={[styles.missingIcon, { backgroundColor: theme.neutralSoft }]}>
                <Icon name="image-outline" size={26} color={theme.textSecondary} />
              </View>
              <View style={styles.missingCopy}>
                <AppText variant="subheading">Image unavailable</AppText>
                <AppText variant="bodySmall" tone="textSecondary" style={styles.center}>
                  The record is still complete. Add a photo from Edit when you have the document
                  nearby.
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/add-document', params: { id: document.id } })
                }
                style={({ pressed }) => [
                  styles.addPhoto,
                  { backgroundColor: theme.neutralSoft },
                  pressed && styles.pressed,
                ]}>
                <Icon name="camera-outline" size={16} color={theme.text} />
                <AppText variant="captionStrong">Add a photo</AppText>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <SectionHeading title="Record details" />
          <View
            style={[
              styles.infoCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <InfoRow label="Category" value={category.label} />
            <InfoRow label="Issued" value={document.issueDate ? formatDate(document.issueDate, 'long') : 'Not recorded'} />
            <InfoRow label="Expires" value={formatDate(document.expiryDate, 'long')} />
            <InfoRow
              label="Reminders"
              value={document.remindersEnabled === false ? 'Turned off' : '90 · 30 · 7 days'}
            />
            <InfoRow label="Added to vault" value={formatDate(document.createdAt, 'long')} last />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title="Reminders" caption={reminderCaption} />
          <View
            style={[
              styles.reminderCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.reminderHeader}>
              <View style={styles.reminderHeaderCopy}>
                <AppText variant="subheading">Expiry reminders</AppText>
                <AppText variant="bodySmall" tone="textSecondary">
                  {reminderBody}
                </AppText>
              </View>
              <View
                style={[
                  styles.reminderState,
                  { backgroundColor: remindersActive ? theme.greenSoft : theme.amberSoft },
                ]}>
                <View
                  style={[
                    styles.stateDot,
                    { backgroundColor: remindersActive ? theme.green : theme.amber },
                  ]}
                />
                <AppText
                  variant="captionStrong"
                  color={remindersActive ? theme.green : theme.amber}>
                  {remindersActive ? 'On' : 'Paused'}
                </AppText>
              </View>
            </View>
            <ReminderTimeline
              expiryDate={document.expiryDate}
              notificationsEnabled={remindersActive}
              showOffState={!notificationsEnabled}
            />
            {notificationsEnabled && documentRemindersOn && permissionBlocked ? (
              <Button
                label="Open phone settings"
                icon="settings-outline"
                iconPosition="left"
                variant="outline"
                compact
                onPress={() => {
                  void Linking.openSettings().catch(() => undefined);
                }}
              />
            ) : null}
          </View>
        </View>

        {document.notes ? (
          <View style={styles.section}>
            <SectionHeading title="Notes" />
            <View
              style={[
                styles.notesCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Icon name="reader-outline" size={18} color={theme.textMuted} />
              <AppText variant="body" tone="textSecondary" style={styles.notesText}>
                {document.notes}
              </AppText>
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button
            label="Edit document"
            icon="create-outline"
            iconPosition="left"
            onPress={() =>
              router.push({ pathname: '/add-document', params: { id: document.id } })
            }
          />
          <Button
            label="Delete document"
            variant="danger"
            icon="trash-outline"
            iconPosition="left"
            onPress={() => setConfirmDelete(true)}
          />
          <AppText variant="caption" tone="textMuted" style={styles.footerNote}>
            Deleting removes the local record and photo reference from this phone.
          </AppText>
        </View>
      </Screen>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete this document?"
        message={`“${document.name}” and its reminder dates will be removed from this phone. This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          successHaptic();
          deleteDocument(document.id);
          router.dismissAll();
        }}
      />
    </View>
  );
}

function InfoRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.infoRow,
        !last && { borderBottomWidth: 1, borderBottomColor: theme.border },
      ]}>
      <AppText variant="bodySmall" tone="textSecondary">
        {label}
      </AppText>
      <AppText variant="captionStrong" style={styles.infoValue} numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  content: {
    paddingTop: 4,
    paddingBottom: 48,
    gap: 22,
  },
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 13,
  },
  heroTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    rowGap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  heroCopy: {
    flex: 1,
    gap: 3,
  },
  referenceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 7,
    marginTop: 6,
  },
  section: {
    gap: 10,
  },
  photoFrame: {
    width: '100%',
    aspectRatio: 1.58,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  missingPhoto: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.lg,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 12,
  },
  missingIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missingCopy: {
    alignItems: 'center',
    gap: 3,
    maxWidth: 300,
  },
  center: {
    textAlign: 'center',
  },
  addPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 44,
  },
  infoCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 13,
  },
  infoValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
  reminderCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 15,
    gap: 17,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reminderHeaderCopy: {
    flex: 1,
    gap: 2,
  },
  reminderState: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  stateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  notesCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  notesText: {
    flex: 1,
  },
  actions: {
    gap: 9,
    paddingTop: 4,
  },
  footerNote: {
    textAlign: 'center',
    marginTop: 2,
    paddingHorizontal: 12,
  },
  pressed: {
    opacity: 0.7,
  },
});
