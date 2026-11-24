import type { IconName } from '@/lib/icons';

export type DocumentCategory = 'passport' | 'id' | 'license' | 'visa' | 'insurance' | 'other';

export type CategoryMeta = {
  id: DocumentCategory;
  label: string;
  shortLabel: string;
  code: string;
  icon: IconName;
  tint: string;
};

export const CATEGORIES: Record<DocumentCategory, CategoryMeta> = {
  passport: {
    id: 'passport',
    label: 'Passport',
    shortLabel: 'Passport',
    code: 'PP',
    icon: 'book-outline',
    tint: '#2F6B58',
  },
  id: {
    id: 'id',
    label: 'National ID card',
    shortLabel: 'ID card',
    code: 'ID',
    icon: 'person-outline',
    tint: '#3B5B8C',
  },
  license: {
    id: 'license',
    label: 'Driving licence',
    shortLabel: 'Licence',
    code: 'DL',
    icon: 'car-outline',
    tint: '#A85B2B',
  },
  visa: {
    id: 'visa',
    label: 'Visa',
    shortLabel: 'Visa',
    code: 'VS',
    icon: 'airplane-outline',
    tint: '#6C5A8C',
  },
  insurance: {
    id: 'insurance',
    label: 'Insurance',
    shortLabel: 'Insurance',
    code: 'IN',
    icon: 'shield-checkmark-outline',
    tint: '#8A6A1E',
  },
  other: {
    id: 'other',
    label: 'Other document',
    shortLabel: 'Other',
    code: 'OT',
    icon: 'document-text-outline',
    tint: '#5E6863',
  },
};

export const CATEGORY_LIST = Object.values(CATEGORIES);

export function getCategory(id: DocumentCategory): CategoryMeta {
  return CATEGORIES[id] ?? CATEGORIES.other;
}
