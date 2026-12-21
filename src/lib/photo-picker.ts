import * as ImagePicker from 'expo-image-picker';

/**
 * Photo selection for a document record (documentation section 9.3): the
 * camera or the photo library, nothing else. The picked file stays where the
 * system put it — the storage layer copies it into the app's private images
 * folder when the record is saved.
 */

export type DocumentPhotoSource = 'camera' | 'library';

export type DocumentPhotoPick =
  | { picked: true; uri: string }
  /** The user closed the picker (`message` is only set for a real problem). */
  | { picked: false; message?: string };

/** Shown in the form when a permission is refused or switched off in Settings. */
const BLOCKED_MESSAGES: Record<DocumentPhotoSource, string> = {
  camera: 'Camera access is switched off. Turn it on in your phone settings to photograph a document.',
  library: 'Photo access is switched off. Turn it on in your phone settings to attach an image.',
};

const FAILED_MESSAGE = 'That photo could not be added. Please try again.';

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  // Re-encodes the photo, which keeps document images a sensible size.
  quality: 0.85,
};

/**
 * Asks for the permission this source needs, opens the system picker and
 * returns the URI of the chosen photo. Cancelling is not an error: it simply
 * returns `{ picked: false }` with no message.
 */
export async function pickDocumentPhoto(source: DocumentPhotoSource): Promise<DocumentPhotoPick> {
  try {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      return { picked: false, message: BLOCKED_MESSAGES[source] };
    }

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(OPTIONS)
        : await ImagePicker.launchImageLibraryAsync(OPTIONS);

    const asset = result.canceled ? undefined : result.assets[0];
    return asset ? { picked: true, uri: asset.uri } : { picked: false };
  } catch {
    return { picked: false, message: FAILED_MESSAGE };
  }
}
