/**
 * Test double for `expo-file-system` (the new File/Directory/Paths API)
 * used by the Jest suite. Files live in an in-memory map keyed by absolute
 * path, so the private `images/` folder rules of documentation section 9.3 —
 * unique names, row written only after the file exists, old file deleted
 * after the row, orphan sweep at launch — can be asserted for real.
 *
 * State lives on `globalThis` (shared with fake-sqlite) so a
 * `jest.resetModules()` relaunch keeps the same files a device would.
 */

import { fakeFileSystemState } from './fake-sqlite';

export const FAKE_DOCUMENT_ROOT = '/doc';

function stripScheme(value: string): string {
  return value.replace(/^file:\/\//, '').replace(/\/+$/, '');
}

function joinPaths(parts: (string | Directory | File)[]): string {
  const segments: string[] = [];
  for (const part of parts) {
    const value = typeof part === 'string' ? stripScheme(part) : part.path;
    if (value) segments.push(value);
  }
  return segments.join('/').replace(/\/{2,}/g, '/');
}

function dirname(path: string): string {
  const index = path.lastIndexOf('/');
  return index <= 0 ? '/' : path.slice(0, index);
}

function basename(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

class Directory {
  readonly path: string;

  constructor(...parts: (string | Directory | File)[]) {
    this.path = joinPaths(parts);
  }

  get uri(): string {
    return `file://${this.path}`;
  }

  get exists(): boolean {
    return fakeFileSystemState().dirs.has(this.path);
  }

  create(options?: { intermediates?: boolean; overwrite?: boolean; idempotent?: boolean }): void {
    const state = fakeFileSystemState();
    if (state.dirs.has(this.path) && !options?.overwrite) {
      if (options?.idempotent) return;
      throw new Error(`Directory already exists: ${this.path}`);
    }
    state.dirs.add(this.path);
    if (options?.intermediates) {
      let parent = dirname(this.path);
      while (parent !== '/') {
        state.dirs.add(parent);
        parent = dirname(parent);
      }
    }
  }

  list(): (Directory | File)[] {
    const state = fakeFileSystemState();
    const entries: (Directory | File)[] = [];
    for (const path of state.files.keys()) {
      if (dirname(path) === this.path) entries.push(new File(path));
    }
    for (const path of state.dirs) {
      if (dirname(path) === this.path && path !== this.path) entries.push(new Directory(path));
    }
    return entries;
  }

  delete(): void {
    fakeFileSystemState().dirs.delete(this.path);
  }
}

class File {
  readonly path: string;

  constructor(...parts: (string | Directory | File)[]) {
    this.path = joinPaths(parts);
  }

  get uri(): string {
    return `file://${this.path}`;
  }

  get name(): string {
    return basename(this.path);
  }

  get extension(): string {
    const name = this.name;
    const index = name.lastIndexOf('.');
    return index < 0 ? '' : name.slice(index + 1);
  }

  get exists(): boolean {
    return fakeFileSystemState().files.has(this.path);
  }

  create(options?: { overwrite?: boolean; intermediates?: boolean }): void {
    const state = fakeFileSystemState();
    if (state.files.has(this.path) && !options?.overwrite) {
      throw new Error(`File already exists: ${this.path}`);
    }
    state.files.set(this.path, new Uint8Array());
  }

  writeSync(content: string | Uint8Array | ArrayBuffer): void {
    const bytes =
      typeof content === 'string'
        ? new TextEncoder().encode(content)
        : content instanceof ArrayBuffer
          ? new Uint8Array(content)
          : content;
    fakeFileSystemState().files.set(this.path, Uint8Array.from(bytes));
  }

  copySync(destination: File): void {
    const source = fakeFileSystemState().files.get(this.path);
    if (source === undefined) throw new Error(`Source file missing: ${this.path}`);
    fakeFileSystemState().files.set(destination.path, Uint8Array.from(source));
  }

  delete(): void {
    const state = fakeFileSystemState();
    if (!state.files.has(this.path)) throw new Error(`File missing: ${this.path}`);
    state.files.delete(this.path);
  }
}

const Paths = {
  document: new Directory(FAKE_DOCUMENT_ROOT),
  cache: new Directory('/cache'),
};

/** The module shape Jest substitutes for `expo-file-system`. */
export function createExpoFileSystemMock(): { Directory: typeof Directory; File: typeof File; Paths: typeof Paths } {
  return { Directory, File, Paths };
}

/** Every stored file path, e.g. `/doc/images/img_20261228_101530_4821.png`. */
export function fakeFilePaths(): string[] {
  return [...fakeFileSystemState().files.keys()].sort();
}

export function fakeFileExists(path: string): boolean {
  return fakeFileSystemState().files.has(path);
}

/** Creates a file directly — used to plant orphans for the launch sweep. */
export function fakeWriteFile(path: string, bytes: Uint8Array = new Uint8Array([1, 2, 3])): void {
  fakeFileSystemState().files.set(path, Uint8Array.from(bytes));
}
