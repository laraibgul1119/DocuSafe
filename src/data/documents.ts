import type { DocumentCategory } from '@/data/categories';

export type DocumentInput = {
  name: string;
  category: DocumentCategory;
  expiryDate: string;
  issueDate?: string;
  notes?: string;
  reference?: string;
  imageAttached?: boolean;
  /**
   * A photo the user chose in the form this session, as a temporary URI.
   * It only travels from the form to the storage layer, which copies it into
   * private storage while the record is written.
   */
  imageUri?: string;
  remindersEnabled?: boolean;
};

export type DocumentRecord = Omit<DocumentInput, 'imageUri'> & {
  id: string;
  createdAt: string;
  /** Relative path of the stored photo (`images/img_…`), when a file exists. */
  imagePath?: string;
};
