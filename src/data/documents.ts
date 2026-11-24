import type { DocumentCategory } from '@/data/categories';
import { addDays, addMonths, startOfToday, toISODate } from '@/lib/dates';

export type DocumentInput = {
  name: string;
  category: DocumentCategory;
  expiryDate: string;
  issueDate?: string;
  notes?: string;
  reference?: string;
  imageAttached?: boolean;
  remindersEnabled?: boolean;
};

export type DocumentRecord = DocumentInput & {
  id: string;
  createdAt: string;
};

export function createSeedDocuments(): DocumentRecord[] {
  const today = toISODate(startOfToday());
  const inDays = (days: number) => addDays(today, days);

  const licenseExpiry = inDays(6);
  const passportExpiry = inDays(42);
  const insuranceExpiry = inDays(75);
  const idExpiry = inDays(214);
  const registrationExpiry = inDays(320);
  const visaExpiry = inDays(-12);

  return [
    {
      id: 'doc-license',
      name: 'Driving Licence',
      category: 'license',
      issueDate: addMonths(licenseExpiry, -60),
      expiryDate: licenseExpiry,
      reference: 'LHR-24-884211',
      imageAttached: true,
      notes: 'Renew at the Lahore licensing office. Bring the original CNIC and a fresh medical certificate.',
      createdAt: addDays(today, -420),
    },
    {
      id: 'doc-passport',
      name: 'Passport',
      category: 'passport',
      issueDate: addMonths(passportExpiry, -108),
      expiryDate: passportExpiry,
      reference: 'AB 4471902',
      imageAttached: true,
      notes: 'Book an appointment at the passport office at least six weeks before travel.',
      createdAt: addDays(today, -620),
    },
    {
      id: 'doc-insurance',
      name: 'Health Insurance',
      category: 'insurance',
      issueDate: addMonths(insuranceExpiry, -11),
      expiryDate: insuranceExpiry,
      reference: 'AHS-2291-04',
      imageAttached: true,
      notes: 'Family plan. Renewal invoice is sent by email one month before expiry.',
      createdAt: addDays(today, -300),
    },
    {
      id: 'doc-id',
      name: 'National ID Card',
      category: 'id',
      issueDate: addMonths(idExpiry, -60),
      expiryDate: idExpiry,
      reference: '37405-1188234-7',
      imageAttached: true,
      notes: 'Keep a scanned copy with the passport records.',
      createdAt: addDays(today, -540),
    },
    {
      id: 'doc-registration',
      name: 'Vehicle Registration',
      category: 'other',
      issueDate: addMonths(registrationExpiry, -11),
      expiryDate: registrationExpiry,
      reference: 'ICT-REG-77102',
      imageAttached: true,
      notes: 'Excise and taxation department. Token tax receipt is filed separately.',
      createdAt: addDays(today, -240),
    },
    {
      id: 'doc-visa',
      name: 'UAE Visit Visa',
      category: 'visa',
      issueDate: addMonths(visaExpiry, -3),
      expiryDate: visaExpiry,
      reference: 'DXB-V-90218',
      imageAttached: false,
      notes: 'Single entry. A new application will be needed for the next trip.',
      createdAt: addDays(today, -90),
    },
  ];
}
