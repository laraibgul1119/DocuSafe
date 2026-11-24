import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { DocumentInput, DocumentRecord } from '@/data/documents';
import { createSeedDocuments } from '@/data/documents';
import { startOfToday, toISODate } from '@/lib/dates';

type DocumentsContextValue = {
  documents: DocumentRecord[];
  notificationsEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
  addDocument: (input: DocumentInput) => DocumentRecord;
  updateDocument: (id: string, input: DocumentInput) => DocumentRecord | undefined;
  deleteDocument: (id: string) => void;
  getDocument: (id: string) => DocumentRecord | undefined;
};

const DocumentsContext = createContext<DocumentsContextValue | null>(null);

function createReference(document: DocumentInput): string {
  if (document.reference?.trim()) return document.reference.trim();
  const prefix = document.category.slice(0, 2).toUpperCase();
  const number = Math.floor(100000 + Math.random() * 900000);
  return `DS-${prefix}-${number}`;
}

export function DocumentsProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<DocumentRecord[]>(createSeedDocuments);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const value = useMemo<DocumentsContextValue>(
    () => ({
      documents,
      notificationsEnabled,
      setNotificationsEnabled,
      addDocument: (input) => {
        const record: DocumentRecord = {
          ...input,
          id: `doc-${Date.now()}`,
          reference: createReference(input),
          createdAt: toISODate(startOfToday()),
        };
        setDocuments((current) => [record, ...current]);
        return record;
      },
      updateDocument: (id, input) => {
        let updated: DocumentRecord | undefined;
        setDocuments((current) =>
          current.map((document) => {
            if (document.id !== id) return document;
            const nextDocument: DocumentRecord = {
              ...document,
              ...input,
              reference: createReference(input),
            };
            updated = nextDocument;
            return nextDocument;
          }),
        );
        return updated;
      },
      deleteDocument: (id) => {
        setDocuments((current) => current.filter((document) => document.id !== id));
      },
      getDocument: (id) => documents.find((document) => document.id === id),
    }),
    [documents, notificationsEnabled],
  );

  return <DocumentsContext.Provider value={value}>{children}</DocumentsContext.Provider>;
}

export function useDocuments(): DocumentsContextValue {
  const value = useContext(DocumentsContext);
  if (!value) throw new Error('useDocuments must be used inside DocumentsProvider');
  return value;
}
