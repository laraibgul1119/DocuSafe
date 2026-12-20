import { Directory, File, Paths } from 'expo-file-system';

/**
 * Private image storage, as designed in documentation section 9.3.
 *
 * Photos are written to an `images` folder inside the app's document
 * directory. Every photo gets a generated unique file name such as
 * `img_20261227_184530_482.png`, so two captures can never overwrite each
 * other. Only the relative path is stored in the `image_path` column; the
 * full path is rebuilt on every read because the operating system may move
 * the app folder after an update or reinstall.
 */

const IMAGES_FOLDER = 'images';

/**
 * A small, valid 96x96 PNG that stands in for a captured photo while the
 * camera flow is not part of version one. It is embedded as bytes so the
 * file can be written synchronously, before the database row is inserted.
 * The image draws a simple document page: a dark border with text lines.
 */
const SAMPLE_PHOTO_BYTES = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 96, 0, 0, 0, 96, 8, 2, 0, 0,
  0, 109, 250, 224, 111, 0, 0, 0, 183, 73, 68, 65, 84, 120, 218, 237, 221, 177, 13, 0, 16, 20, 4,
  80, 75, 88, 68, 111, 86, 11, 232, 12, 72, 98, 0, 229, 143, 240, 228, 38, 120, 205, 191, 171, 164,
  92, 139, 28, 146, 16, 0, 2, 20, 6, 52, 189, 253, 0, 1, 2, 4, 8, 16, 32, 64, 128, 0, 1, 2, 4, 8, 16,
  160, 87, 128, 218, 232, 207, 4, 16, 32, 64, 128, 0, 253, 6, 228, 204, 3, 2, 4, 8, 16, 32, 64, 128,
  172, 121, 69, 17, 16, 32, 64, 128, 0, 89, 243, 122, 16, 32, 64, 128, 0, 1, 2, 4, 200, 154, 215,
  164, 1, 1, 2, 4, 8, 144, 53, 175, 7, 1, 2, 4, 8, 16, 32, 64, 128, 20, 69, 77, 26, 16, 32, 64, 128,
  0, 57, 243, 128, 0, 1, 2, 4, 8, 16, 32, 64, 119, 20, 69, 64, 128, 0, 1, 2, 4, 200, 153, 7, 4, 8,
  16, 32, 64, 128, 0, 1, 2, 4, 8, 16, 160, 123, 128, 196, 207, 44, 128, 0, 5, 103, 1, 158, 99, 0,
  179, 12, 208, 29, 98, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

function imagesDirectory(): Directory {
  const directory = new Directory(Paths.document, IMAGES_FOLDER);
  if (!directory.exists) directory.create({ idempotent: true, intermediates: true });
  return directory;
}

/**
 * Creates a uniquely named photo file inside `images/` and returns it.
 * The name follows documentation 9.3 — `img_YYYYMMDD_HHMMSS_mmm.ext` —
 * and if the same millisecond is ever hit twice, the next millisecond is
 * tried, so two captures can never overwrite each other.
 */
function createImageFile(extension: string): File {
  const directory = imagesDirectory();
  const base = Date.now();
  const pad = (value: number, width = 2) => value.toString().padStart(width, '0');

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const now = new Date(base + attempt);
    const stamp =
      `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
      `_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}` +
      `_${pad(now.getMilliseconds(), 3)}`;
    const file = new File(directory, `img_${stamp}.${extension}`);
    try {
      file.create();
      return file;
    } catch {
      // That millisecond is already used — try the next one.
    }
  }
  throw new Error('A unique photo file name could not be created.');
}

function toFile(relativePath: string): File {
  return new File(Paths.document, ...relativePath.split('/'));
}

/**
 * Writes the embedded sample photo for a record and returns its relative
 * path (for example `images/img_20261227_184530_4821.png`).
 */
export function saveSampleImage(): string {
  const file = createImageFile('png');
  file.writeSync(SAMPLE_PHOTO_BYTES);
  return `${IMAGES_FOLDER}/${file.name}`;
}

/**
 * Copies a captured or picked photo (given as a file URI) into private
 * storage and returns the relative path of the stored copy. The destination
 * file was just created to reserve its unique name, so the copy overwrites
 * that empty file.
 */
export function saveDocumentImage(sourceUri: string): string {
  const match = /\.([A-Za-z0-9]+)$/.exec(sourceUri);
  const extension = match?.[1]?.toLowerCase() ?? 'jpg';
  const destination = createImageFile(extension);
  try {
    new File(sourceUri).copySync(destination, { overwrite: true });
  } catch (error) {
    // The empty destination was created to reserve its unique name, so a
    // failed copy has to take it back out again.
    try {
      destination.delete();
    } catch {
      // Best effort: removeUnreferencedImages() sweeps it at the next launch.
    }
    throw error;
  }
  return `${IMAGES_FOLDER}/${destination.name}`;
}

/**
 * Rebuilds the full path of a stored photo from its relative path.
 * Returns null when there is no photo or the file is missing, so the screen
 * can show its image-unavailable placeholder (documentation section 9.7).
 */
export function resolveImagePath(relativePath: string | null | undefined): string | null {
  if (!relativePath) return null;
  try {
    const file = toFile(relativePath);
    return file.exists ? file.uri : null;
  } catch {
    return null;
  }
}

/**
 * Removes a photo file. A missing or unreadable file is not an error: the
 * record stays usable and leftovers are swept at the next launch.
 */
export function deleteImage(relativePath: string | null | undefined): void {
  if (!relativePath) return;
  try {
    const file = toFile(relativePath);
    if (file.exists) file.delete();
  } catch {
    // Best effort: removeUnreferencedImages() cleans up at the next launch.
  }
}

/**
 * Deletes every file in the images folder that no record points to, so a
 * photo left behind by a failed delete never survives a relaunch.
 */
export function removeUnreferencedImages(referencedPaths: string[]): void {
  try {
    const directory = imagesDirectory();
    if (!directory.exists) return;

    const keep = new Set(referencedPaths);
    for (const entry of directory.list()) {
      if (!(entry instanceof File)) continue;
      const relativePath = `${IMAGES_FOLDER}/${entry.name}`;
      if (keep.has(relativePath)) continue;
      entry.delete();
    }
  } catch {
    // Best effort: the sweep simply runs again at the next launch.
  }
}
