import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateField } from '@/components/date-picker-sheet';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SwitchRow } from '@/components/ui/switch-row';
import { TextField } from '@/components/ui/text-field';
import { Radius } from '@/constants/theme';
import { CATEGORY_LIST, getCategory, type DocumentCategory } from '@/data/categories';
import type { DocumentInput } from '@/data/documents';
import { validateDocumentInput, type DocumentValidationFields } from '@/data/document-store';
import { useDocuments } from '@/context/documents-context';
import { useTheme } from '@/hooks/use-theme';
import {
  addMonths,
  formatDate,
  getReminderSchedule,
  startOfToday,
  toISODate,
} from '@/lib/dates';
import { successHaptic } from '@/lib/haptics';
import { resolveImagePath } from '@/lib/images';
import { pickDocumentPhoto, type DocumentPhotoSource } from '@/lib/photo-picker';

// The same field checks the storage layer applies before every write, so the
// form can never accept an input the database would reject (section 9.7).
type FormErrors = DocumentValidationFields;

export default function AddDocumentScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { documents, addDocument, updateDocument, notificationsEnabled } = useDocuments();

  const existing = id ? documents.find((document) => document.id === id) : undefined;
  const isEditing = Boolean(id && existing);
  const today = toISODate(startOfToday());

  const storedPhotoUri = existing?.imagePath ? resolveImagePath(existing.imagePath) : null;

  const [name, setName] = useState(existing?.name ?? '');
  const [category, setCategory] = useState<DocumentCategory | undefined>(existing?.category);
  const [issueDate, setIssueDate] = useState<string | undefined>(existing?.issueDate);
  const updateIssueDate = (value: string | undefined) => setIssueDate(value);
  const [expiryDate, setExpiryDate] = useState(
    existing?.expiryDate ?? addMonths(today, 12),
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  // The photo shown in the form: the stored one while editing, or a photo
  // chosen in this session. `photoPicked` marks the ones not saved yet.
  const [photoUri, setPhotoUri] = useState<string | null>(storedPhotoUri);
  const [photoPicked, setPhotoPicked] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [remindersOn, setRemindersOn] = useState(existing?.remindersEnabled ?? true);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  const reminderPreview = useMemo(
    () => getReminderSchedule(expiryDate || today),
    [expiryDate, today],
  );

  /** Opens the camera or the library and attaches the photo that comes back. */
  const choosePhoto = async (source: DocumentPhotoSource) => {
    setPhotoError(null);
    setPickingPhoto(true);
    try {
      const pick = await pickDocumentPhoto(source);
      if (pick.picked) {
        setPhotoUri(pick.uri);
        setPhotoPicked(true);
      } else if (pick.message) {
        setPhotoError(pick.message);
      }
    } finally {
      setPickingPhoto(false);
    }
  };

  const removePhoto = () => {
    setPhotoUri(null);
    setPhotoPicked(false);
    setPhotoError(null);
  };

  if (id && !existing) {
    return (
      <Screen scroll edges={['top']}>
        <ScreenHeader
          title="Document"
          eyebrow="Not found"
          brand
          onBack={() => router.back()}
          onClose
        />
        <EmptyState
          icon="document-outline"
          title="This record is no longer here"
          description="It may have been deleted. Go back to the dashboard to see the rest of your vault."
          actionLabel="Back to dashboard"
          onAction={() => router.dismissAll()}
        />
      </Screen>
    );
  }

  const save = () => {
    Keyboard.dismiss();
    const nextErrors: FormErrors = validateDocumentInput({
      name,
      category,
      expiryDate,
      issueDate,
    });

    setSaveError(null);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (!category || !expiryDate) return;

    const input: DocumentInput = {
      name: name.trim(),
      category,
      issueDate,
      expiryDate,
      notes: notes.trim() || undefined,
      imageAttached: Boolean(photoUri),
      // A photo chosen in this session is copied into private storage while
      // the record is written; an unchanged photo keeps its stored file.
      imageUri: photoPicked && photoUri ? photoUri : undefined,
      remindersEnabled: remindersOn,
      reference: existing?.reference,
    };

    try {
      const record = existing ? updateDocument(existing.id, input) ?? existing : addDocument(input);
      successHaptic();
      router.replace({
        pathname: '/reminder-confirmation',
        params: { id: record.id, mode: isEditing ? 'edit' : 'new' },
      });
    } catch (error) {
      // A storage failure leaves the previous record untouched (section 9.7);
      // stay on the form so the user can retry without losing their input.
      setSaveError(
        error instanceof Error
          ? error.message
          : 'The document could not be saved. Your previous records are unchanged.',
      );
    }
  };

  return (
    <View style={[styles.wrap, { backgroundColor: theme.background }]}>
      <Screen scroll contentContainerStyle={styles.content}>
        <ScreenHeader
          title={isEditing ? 'Edit document' : 'New document'}
          eyebrow={isEditing ? 'Update record' : 'Expiry record'}
          brand
          onBack={() => router.back()}
          onClose
        />

        <View style={styles.intro}>
          <AppText variant="displaySmall">
            {isEditing ? 'Keep the record accurate.' : 'What are we keeping safe?'}
          </AppText>
          <AppText variant="bodySmall" tone="textSecondary">
            {isEditing
              ? 'Update any details below. Reminder dates are recalculated when you save.'
              : 'Add the details you can see on the document. Nothing is read automatically.'}
          </AppText>
        </View>

        {saveError ? (
          <View style={[styles.saveError, { backgroundColor: theme.redSoft, borderColor: theme.red }]}>
            <Icon name="alert-circle-outline" size={18} color={theme.red} />
            <View style={styles.saveErrorCopy}>
              <AppText variant="bodySmall" color={theme.red}>
                {saveError}
              </AppText>
              <AppText variant="caption" color={theme.red}>
                Nothing was changed. Check your phone storage and try again.
              </AppText>
            </View>
          </View>
        ) : null}

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <AppText variant="label" tone="textMuted">
            Document
          </AppText>

          <TextField
            label="Document name"
            icon="document-text-outline"
            value={name}
            onChangeText={(value) => {
              setName(value);
              if (errors.name) setErrors((current) => ({ ...current, name: undefined }));
            }}
            placeholder="e.g. Passport, Health insurance"
            autoCapitalize="words"
            returnKeyType="next"
            error={errors.name}
          />

          <View>
            <View style={styles.labelRow}>
              <AppText variant="label" tone="textSecondary">
                Category
              </AppText>
              <AppText variant="caption" tone="textMuted">
                Pick one
              </AppText>
            </View>

            <View style={styles.categoryGrid}>
              {CATEGORY_LIST.map((item) => {
                const selected = category === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={item.label}
                    onPress={() => {
                      setCategory(item.id);
                      if (errors.category) {
                        setErrors((current) => ({ ...current, category: undefined }));
                      }
                    }}
                    style={({ pressed }) => [
                      styles.category,
                      {
                        backgroundColor: selected ? theme.accentSoft : theme.input,
                        borderColor: selected ? theme.accent : theme.border,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <Icon
                      name={item.icon}
                      size={20}
                      color={selected ? theme.accent : item.tint}
                    />
                    <AppText
                      variant="caption"
                      color={selected ? theme.accentPressed : theme.textSecondary}
                      numberOfLines={1}
                      style={styles.categoryLabel}>
                      {item.shortLabel}
                    </AppText>
                    {selected ? (
                      <View style={[styles.selectedMark, { backgroundColor: theme.accent }]}>
                        <Icon name="checkmark" size={9} color={theme.onAccent} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {errors.category ? (
              <AppText variant="bodySmall" color={theme.red} style={styles.error}>
                {errors.category}
              </AppText>
            ) : null}
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.cardTitleRow}>
            <AppText variant="label" tone="textMuted">
              Dates
            </AppText>
            <View style={[styles.todayChip, { backgroundColor: theme.neutralSoft }]}>
              <Icon name="calendar-outline" size={12} color={theme.textSecondary} />
              <AppText variant="caption" tone="textSecondary">
                Today is {formatDate(today)}
              </AppText>
            </View>
          </View>

          <DateField
            label="Issue date"
            value={issueDate}
            onChange={(value) => {
              updateIssueDate(value);
              if (errors.issueDate) {
                setErrors((current) => ({ ...current, issueDate: undefined }));
              }
            }}
            optional
            allowClear
            error={errors.issueDate}
            helper="Useful when a renewal needs the original issue date."
          />

          <DateField
            label="Expiry date"
            value={expiryDate}
            onChange={(value) => {
              if (value) setExpiryDate(value);
              if (errors.expiryDate) {
                setErrors((current) => ({ ...current, expiryDate: undefined }));
              }
            }}
            error={errors.expiryDate}
            helper={
              category
                ? `Saving as ${getCategory(category).label.toLowerCase()}.`
                : 'This is the date DocuSafe will count down to.'
            }
          />
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.cardTitleRow}>
            <AppText variant="label" tone="textMuted">
              Document photo
            </AppText>
            <AppText variant="caption" tone="textMuted">
              {photoUri ? 'On this device' : 'Optional'}
            </AppText>
          </View>

          {photoUri ? (
            <View style={styles.photoWrap}>
              <View
                style={[
                  styles.photoFrame,
                  { backgroundColor: theme.input, borderColor: theme.borderStrong },
                ]}>
                <Image
                  source={{ uri: photoUri }}
                  style={styles.photo}
                  contentFit="contain"
                  transition={140}
                  accessibilityLabel="Attached document photo"
                />
              </View>

              <View style={styles.photoActions}>
                <View style={styles.attachedRow}>
                  <Icon name="checkmark-circle" size={16} color={theme.green} />
                  <AppText variant="bodySmall" tone="textSecondary">
                    {photoPicked ? 'Ready to attach when you save' : 'Photo attached'}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove the attached photo"
                  onPress={removePhoto}
                  disabled={pickingPhoto}
                  hitSlop={14}
                  style={({ pressed }) => pressed && styles.pressed}>
                  <AppText variant="captionStrong" color={theme.red}>
                    Remove
                  </AppText>
                </Pressable>
              </View>

              <View style={styles.captureActions}>
                <Button
                  label="Take photo"
                  icon="camera-outline"
                  iconPosition="left"
                  variant="accent"
                  compact
                  disabled={pickingPhoto}
                  onPress={() => choosePhoto('camera')}
                  style={styles.captureButton}
                />
                <Button
                  label="Choose from library"
                  icon="image-outline"
                  iconPosition="left"
                  variant="outline"
                  compact
                  disabled={pickingPhoto}
                  onPress={() => choosePhoto('library')}
                  style={styles.captureButton}
                />
              </View>

              {photoError ? (
                <AppText variant="bodySmall" color={theme.red}>
                  {photoError}
                </AppText>
              ) : null}
            </View>
          ) : (
            <View
              style={[
                styles.capture,
                { borderColor: theme.borderStrong, backgroundColor: theme.input },
              ]}>
              <View style={[styles.captureIcon, { backgroundColor: theme.neutralSoft }]}>
                <Icon name="camera-outline" size={24} color={theme.textSecondary} />
              </View>
              <View style={styles.captureCopy}>
                <AppText variant="subheading">Add an image of the document</AppText>
                <AppText variant="bodySmall" tone="textSecondary" style={styles.center}>
                  Photograph it now or pick a picture you already have. The image is stored on this
                  phone only.
                </AppText>
              </View>

              <View style={styles.captureActions}>
                <Button
                  label="Take photo"
                  icon="camera-outline"
                  iconPosition="left"
                  variant="accent"
                  compact
                  disabled={pickingPhoto}
                  onPress={() => choosePhoto('camera')}
                  style={styles.captureButton}
                />
                <Button
                  label="Choose from library"
                  icon="image-outline"
                  iconPosition="left"
                  variant="outline"
                  compact
                  disabled={pickingPhoto}
                  onPress={() => choosePhoto('library')}
                  style={styles.captureButton}
                />
              </View>

              {photoError ? (
                <AppText variant="bodySmall" color={theme.red} style={styles.center}>
                  {photoError}
                </AppText>
              ) : null}
            </View>
          )}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <AppText variant="label" tone="textMuted">
            Notes
          </AppText>
          <TextField
            multiline
            value={notes}
            onChangeText={setNotes}
            placeholder="Renewal office, documents to bring, or anything useful..."
            maxLength={280}
            helper={`${notes.length}/280 characters`}
          />
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <SwitchRow
            icon="notifications-outline"
            title="Expiry reminders"
            description="Notify me 90, 30 and 7 days before this document expires."
            value={remindersOn}
            onValueChange={setRemindersOn}
          />

          <View style={[styles.reminderPreview, { borderTopColor: theme.border }]}>
            {reminderPreview.map((reminder) => {
              const passed = reminder.state === 'sent';
              const paused = !notificationsEnabled || !remindersOn;
              const accent = passed
                ? theme.textMuted
                : paused
                  ? theme.amber
                  : theme.green;

              return (
                <View
                  key={reminder.offset}
                  style={[
                    styles.reminderChip,
                    { backgroundColor: theme.input, borderColor: theme.border },
                  ]}>
                  <View style={[styles.reminderDot, { backgroundColor: accent }]} />
                  <View style={styles.reminderText}>
                    <AppText variant="captionStrong">{reminder.offset} days before</AppText>
                    <AppText variant="caption" tone="textMuted">
                      {formatDate(reminder.date)}
                    </AppText>
                  </View>
                  {passed ? (
                    <AppText variant="caption" tone="textMuted">
                      Passed
                    </AppText>
                  ) : null}
                </View>
              );
            })}
          </View>

          <AppText variant="bodySmall" tone="textMuted">
            Only reminder dates that are still in the future will be scheduled.
          </AppText>
        </View>
      </Screen>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: theme.background,
            borderTopColor: theme.border,
            paddingBottom: Math.max(insets.bottom, 12) + 12,
          },
        ]}>
        <Button
          label={isEditing ? 'Save changes' : 'Save document'}
          icon="checkmark"
          iconPosition="left"
          onPress={save}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  content: {
    paddingTop: 4,
    paddingBottom: 126,
    gap: 16,
  },
  intro: {
    gap: 5,
    paddingBottom: 2,
  },
  saveError: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 12,
  },
  saveErrorCopy: {
    flex: 1,
    gap: 2,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 15,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  category: {
    width: '31%',
    minHeight: 76,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 9,
  },
  categoryLabel: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  selectedMark: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  todayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  photoWrap: {
    gap: 10,
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  attachedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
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
  capture: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.lg,
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 11,
  },
  captureActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
  },
  captureButton: {
    flexGrow: 1,
    minWidth: 150,
  },
  captureIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureCopy: {
    alignItems: 'center',
    gap: 3,
    maxWidth: 290,
  },
  center: {
    textAlign: 'center',
  },
  reminderPreview: {
    borderTopWidth: 1,
    paddingTop: 13,
    gap: 7,
  },
  reminderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  reminderDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  reminderText: {
    flex: 1,
    gap: 0,
  },
  error: {
    marginTop: 7,
    marginLeft: 2,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  pressed: {
    opacity: 0.7,
  },
});
