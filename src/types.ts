export interface Payment {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  description: string;
  receiptUrl?: string; // Optional simulation of receipts
  isEncrypted?: boolean;
}

export interface Installment {
  id: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: "Belum Bayar" | "Lunas" | "Terlambat";
  paidDate?: string;
  description: string;
}

export interface BudgetItem {
  id: string;
  category: string; // Catering, Dekor, MUA, Baju, Entertainment, Souvenir, KUA, Lainnya
  itemName: string;
  allocated: number;
  actual: number;
  status: "Draft" | "DP" | "Lunas";
  notes?: string;
  payments?: Payment[];
}

export interface Guest {
  id: string;
  name: string;
  subName?: string; // Sub-Nama Tamu (e.g. Keluarga Bapak A, Rekan B, dsb)
  rsvp: "Hadir" | "Tidak Hadir" | "Pending";
  category: string; // "Keluarga" | "Teman Kantor" | "Teman Sekolah" | "VVIP" | "Lainnya" etc.
  contact: string;
  invitedCount: number;
  checkedIn: boolean;
  notes?: string;
}

export interface Vendor {
  id: string;
  category: string;
  name: string;
  specialization?: string; // Spesialisasi/detail nama vendor
  contactPerson?: string; // Nama orang/CP
  contact: string;
  status: "Riset" | "Dihubungi" | "Nego" | "DP" | "Lunas" | "Selesai";
  price: number;
  rating?: number; // 1-5 for comparison
  benefits?: string; // newline-separated benefits for comparison
  cons?: string; // Kekurangan / kelemahan vendor
  photoUrl?: string; // Flyer/Instagram screenshot
  photoUrls?: string[]; // Multiple photos/screenshots
  isChosen?: boolean; // Explicitly marked as chosen vendor
  todoChecklist?: string[]; // Dynamic task checklists (e.g. "DP", "TM", etc)
  notes: string;
  installments: Installment[];
  payments: Payment[];
  meetings?: VendorMeeting[]; // Dynamic scheduled meetings
  calendarEventId?: string;
  updatedAt?: string;
  mapEmbedUrl?: string;
  mapLocationName?: string;
}

export interface VendorMeeting {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  location?: string;
  description?: string;
}

export interface KUADocument {
  id: string;
  name: string;
  requiredFor: "Pria" | "Wanita" | "Bersama";
  status: "Belum Ada" | "Dalam Proses" | "Selesai";
  isEncrypted: boolean;
  encryptedData?: string; // Encrypted notes/details
  fileUrl?: string;
  photoUrl?: string; // Foto bukti/dokumentasi/evaluasi berkas
  notes: string; // plaintext when not encrypted, or placeholder when encrypted
  updatedAt: string;
}

export interface CustomRole {
  id: string;
  name: string;
  pin: string;
  permissions: {
    dashboard: "none" | "view" | "edit";
    vendors: "none" | "view" | "edit";
    guests: "none" | "view" | "edit";
    kua: "none" | "view" | "edit";
    collaboration: "none" | "view" | "edit";
    lamaran?: "none" | "view" | "edit";
  };
}

export interface Wedding {
  id: string;
  ownerEmail: string;
  partnerEmail: string;
  weddingDate: string; // YYYY-MM-DD
  ownerName: string;
  partnerName: string;
  budgetTotal: number;
  createdAt: string;
  pin?: string;
  password?: string;
  roles?: CustomRole[];
  rolePins?: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: "payment" | "vendor" | "document" | "system";
  createdAt: string;
  read: boolean;
}

export interface Transaction {
  id: string;
  type: "pemasukan" | "pengeluaran";
  category: string;
  amount: number;
  date: string;
  description: string;
  notes?: string;
  photos?: string[]; // small/medium compressed base64 images
  createdAt?: string;
}

export interface LamaranHantaran {
  id: string;
  itemName: string;
  fromRole: "Pria" | "Wanita";
  category: "Kotak Seserahan" | "Pakaian & Kain" | "Perhiasan & Cincin" | "Perlengkapan Ibadah" | "Kosmetik & Skincare" | "Makanan & Makanan Tradisional" | "Lainnya";
  estimatedCost: number;
  actualCost: number;
  status: "Rencana" | "Dibeli" | "Sedang Dihias" | "Selesai Siap";
  boxNumber?: string;
  notes?: string;
}

export interface LamaranGuest {
  id: string;
  name: string;
  side: "Keluarga Pria" | "Keluarga Wanita" | "Tamu Khusus";
  contact?: string;
  count: number;
  confirmed: boolean;
  notes?: string;
}

export interface LamaranRundown {
  id: string;
  time: string; // HH:MM e.g. "09:30"
  activity: string;
  personInCharge: string;
  notes?: string;
}

export interface LamaranBudget {
  id: string;
  itemName: string;
  category: string;
  allocated: number;
  actual: number;
  status: "Rencana" | "DP" | "Lunas";
  notes?: string;
}

export interface LamaranData {
  eventDate: string; // YYYY-MM-DD
  eventTime: string; // HH:MM
  location: string;
  dressCode: string;
  budgetTotal: number;
  notes?: string;
  hantaranList: LamaranHantaran[];
  guestList: LamaranGuest[];
  rundownList: LamaranRundown[];
  budgetList?: LamaranBudget[];
}


