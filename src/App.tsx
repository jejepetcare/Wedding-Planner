import React, { useState, useEffect } from "react";
import { 
  Heart, 
  DollarSign, 
  Users, 
  Briefcase, 
  FileLock2, 
  Share2, 
  Bell, 
  LogOut, 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  ShieldCheck,
  TrendingUp,
  Sparkles,
  Smartphone,
  ChevronDown,
  ChevronUp,
  Pencil,
  AlertCircle,
  Menu,
  ChevronLeft,
  ChevronRight,
  Eye
} from "lucide-react";
import { 
  db, 
  auth, 
  initAuth, 
  googleSignIn, 
  logoutUser, 
  getCachedAccessToken,
  setCachedAccessToken,
  anonymousSignIn
} from "./lib/firebase";
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc,
  collection, 
  onSnapshot,
  getDocs,
  query,
  where
} from "firebase/firestore";
import { 
  BudgetItem, 
  Guest, 
  Vendor, 
  KUADocument, 
  Wedding, 
  NotificationItem,
  CustomRole,
  Transaction,
  LamaranData
} from "./types";

import BudgetDashboard from "./components/BudgetDashboard";
import GuestList from "./components/GuestList";
import VendorComparison from "./components/VendorComparison";
import SelectedVendors from "./components/SelectedVendors";
import KUADocuments from "./components/KUADocuments";
import Collaboration from "./components/Collaboration";
import NotificationCenter from "./components/NotificationCenter";
import LamaranPreparation from "./components/LamaranPreparation";

const TABS = [
  { id: "dashboard", label: "Dashboard Anggaran", icon: DollarSign },
  { id: "lamaran", label: "Persiapan Lamaran", icon: Sparkles },
  { id: "vendors", label: "Manajemen Vendor", icon: Briefcase },
  { id: "selected_vendors", label: "Vendor Terpilih", icon: CheckCircle2 },
  { id: "guests", label: "Daftar Tamu (RSVP)", icon: Users },
  { id: "kua", label: "Berkas KUA & Enkripsi", icon: FileLock2 },
  { id: "collaboration", label: "Pasangan & Sync", icon: Share2 },
  { id: "notifications", label: "Notifikasi", icon: Bell }
];

const PALETTES = [
  {
    name: "Classic Sage Green",
    primaryColor: "#7D8F69",
    colors: ["#F4F6F1", "#E7ECDE", "#D1DCBF", "#B2C499", "#93AB73", "#7D8F69", "#627250", "#4C593F", "#3F4935", "#353D2D"],
    bgColors: ["#F8F7F3", "#EAE8DF", "#DCD9CC"]
  },
  {
    name: "Rose Gold & Romance",
    primaryColor: "#D96B85",
    colors: ["#FFF5F6", "#FFE6E9", "#FDC7CE", "#F99DAA", "#F46F84", "#D96B85", "#B3465F", "#943048", "#7A2237", "#5E1424"],
    bgColors: ["#FFF8F8", "#FCEEEF", "#F6D9DC"]
  },
  {
    name: "Royal Navy & Champagne",
    primaryColor: "#1D3557",
    colors: ["#F0F4F8", "#D9E2EC", "#BCCCDC", "#9FB3C8", "#627D98", "#1D3557", "#102A43", "#0B1B3D", "#07122D", "#03081E"],
    bgColors: ["#FAF7F0", "#EFECE3", "#E3DFD4"]
  },
  {
    name: "Emerald & Warm Sand",
    primaryColor: "#1B4D3E",
    colors: ["#EAF2ED", "#D1E2D6", "#B3CCBC", "#94B59E", "#608A6F", "#1B4D3E", "#143D31", "#0D2D24", "#08211A", "#041410"],
    bgColors: ["#F6F5EE", "#EAE8DD", "#DDDBCB"]
  },
  {
    name: "Sunset Amber & Pearl",
    primaryColor: "#D47A22",
    colors: ["#FFF9F2", "#FFEED9", "#FED7B3", "#FEBE8C", "#F9994C", "#D47A22", "#AD5B11", "#8F460A", "#733304", "#542101"],
    bgColors: ["#FDFBF7", "#F7F3E9", "#ECE4D3"]
  },
  {
    name: "Lavender Breeze",
    primaryColor: "#8A81E1",
    colors: ["#F7F7FD", "#ECEBFC", "#DBDAF8", "#C3C1F4", "#A29FEE", "#8A81E1", "#6B61CD", "#554BB9", "#443CA0", "#312B7D"],
    bgColors: ["#FDFDFF", "#F4F3FA", "#E9E7F4"]
  }
];

const DEMO_OFFLINE_DATA = {
  weddingDetails: {
    id: "anditias",
    ownerName: "Andi",
    partnerName: "Tias",
    weddingDate: "2027-07-05",
    budgetTotal: 150000000,
    pin: "123456",
    createdAt: new Date().toISOString()
  },
  budgetItems: [
    { id: "b1", itemName: "Sewa Gedung & Katering", category: "Katering & Gedung", allocated: 75000000, status: "DP", notes: "Uang muka lunas, pelunasan H-30", payments: [{ id: "p1", amount: 35000000, date: "2026-06-10", notes: "Pembayaran DP 1", simulatedReceipt: null }] },
    { id: "b2", itemName: "Rias & Busana Pengantin", category: "Rias & Busana", allocated: 20000000, status: "DP", notes: "DP 5 juta", payments: [{ id: "p2", amount: 5000000, date: "2026-06-12", notes: "DP Rias", simulatedReceipt: null }] },
    { id: "b3", itemName: "Dekorasi & Pelaminan", category: "Dekorasi & Dokumentasi", allocated: 25000000, status: "Belum", notes: "Belum dibayar", payments: [] },
    { id: "b4", itemName: "Foto & Video Pernikahan", category: "Dekorasi & Dokumentasi", allocated: 15000000, status: "Lunas", notes: "Lunas", payments: [{ id: "p4", amount: 15000000, date: "2026-06-15", notes: "Pelunasan Foto", simulatedReceipt: null }] },
    { id: "b5", itemName: "Undangan Fisik & Digital", category: "Lain-lain", allocated: 5000000, status: "Lunas", notes: "Undangan digital selesai", payments: [{ id: "p5", amount: 5000000, date: "2026-06-16", notes: "Lunas Undangan", simulatedReceipt: null }] }
  ],
  guests: [
    { id: "g1", name: "Budi Santoso", category: "Keluarga", rsvpStatus: "Hadir", tableNumber: "Tabel 1", notes: "Membawa 2 pendamping", guestCount: 2, updatedAt: new Date().toISOString() },
    { id: "g2", name: "Siti Rahmawati", category: "VVIP", rsvpStatus: "Hadir", tableNumber: "VIP 1", notes: "Alergi seafood", guestCount: 1, updatedAt: new Date().toISOString() },
    { id: "g3", name: "Joko Widodo (Rekan)", category: "Teman Kantor", rsvpStatus: "Belum Respon", tableNumber: "Tabel 4", notes: "", guestCount: 0, updatedAt: new Date().toISOString() },
    { id: "g4", name: "Anisa Putri", category: "Teman Sekolah", rsvpStatus: "Tidak Hadir", tableNumber: "", notes: "Sedang di luar kota", guestCount: 0, updatedAt: new Date().toISOString() }
  ],
  vendors: [
    { id: "v1", name: "Pandan Sari Catering", category: "Katering", rating: 4.8, pricing: 65000000, portfolioUrls: [], notes: "Katering tradisional Jawa", isChosen: true, isComparisonSelected: true, installments: [{ id: "i1", amount: 25000000, dueDate: "2026-10-10", status: "Lunas" }, { id: "i2", amount: 40000000, dueDate: "2027-06-05", status: "Belum" }], meetings: [], mapLocationName: "Sasana Kriya TMII Jakarta" },
    { id: "v2", name: "Glow Rias Pengantin", category: "Rias", rating: 4.9, pricing: 18000000, portfolioUrls: [], notes: "Rias adat & modern Sunda", isChosen: true, isComparisonSelected: true, installments: [{ id: "i3", amount: 5000000, dueDate: "2026-09-12", status: "Lunas" }, { id: "i4", amount: 13000000, dueDate: "2027-06-12", status: "Belum" }], meetings: [] },
    { id: "v3", name: "Harmoni Music & Entertainment", category: "Entertainment", rating: 4.7, pricing: 12000000, portfolioUrls: [], notes: "Acoustic band & MC", isChosen: false, isComparisonSelected: true, installments: [], meetings: [] }
  ],
  kuaDocs: [
    { id: "k1", name: "Surat Pengantar RT/RW (Model N1)", requiredFor: "Bersama", status: "Selesai", isEncrypted: false, notes: "Sudah diurus RT", updatedAt: new Date().toISOString().split('T')[0] },
    { id: "k2", name: "Surat Pengantar Kelurahan (Model N2)", requiredFor: "Bersama", status: "Selesai", isEncrypted: false, notes: "Sudah ditandatangani", updatedAt: new Date().toISOString().split('T')[0] },
    { id: "k3", name: "Pasfoto Ukuran 2x3 & 4x6 Latar Biru", requiredFor: "Bersama", status: "Dalam Proses", isEncrypted: false, notes: "Tinggal cetak", updatedAt: new Date().toISOString().split('T')[0] }
  ],
  notifications: [
    { id: "notif1", title: "Selamat Datang di Akun Demo!", message: "Gunakan akun demo anditias untuk bereksperimen dengan seluruh fitur secara instan.", type: "system", createdAt: new Date().toLocaleTimeString(), read: false }
  ],
  transactions: [
    { id: "t1", type: "pemasukan", category: "Sponsor", amount: 50000000, date: "2026-06-01", description: "Sumbangan Orang Tua Mempelai Wanita", notes: "Untuk tambahan sewa gedung & katering", photos: [] },
    { id: "t2", type: "pengeluaran", category: "Catering", amount: 35000000, date: "2026-06-10", description: "Bayar DP 1 Pandan Sari Catering", notes: "Transfer bank BCA", photos: [] }
  ],
  lamaranData: {
    eventDate: "2026-12-20",
    eventTime: "10:00",
    location: "Kediaman Mempelai Wanita - Jakarta South",
    dressCode: "Batik Modern & Kebaya Rose Gold",
    budgetTotal: 25000000,
    notes: "Keluarga pria rombongan sekitar 15 orang menggunakan 3 mobil.",
    hantaranList: [
      { id: "h1", itemName: "Cincin Tunangan / Lamaran (Sepasang)", fromRole: "Pria", category: "Perhiasan & Cincin", estimatedCost: 8000000, actualCost: 8200000, status: "Selesai Siap", boxNumber: "Kotak Utama", notes: "Emas putih 750 + Berlian sintetis" },
      { id: "h2", itemName: "Set Kitab Suci & Mukena Sutra", fromRole: "Pria", category: "Perlengkapan Ibadah", estimatedCost: 1500000, actualCost: 1400000, status: "Selesai Siap", boxNumber: "Kotak 1", notes: "Sutra halus warna nude" },
      { id: "h3", itemName: "Set Baju Kebaya & Kain Batik Premium", fromRole: "Pria", category: "Pakaian & Kain", estimatedCost: 2500000, actualCost: 2700000, status: "Sedang Dihias", boxNumber: "Kotak 2", notes: "Kain batik Tulis Solo" },
      { id: "h4", itemName: "Set Skincare & Kosmetik High End", fromRole: "Pria", category: "Kosmetik & Skincare", estimatedCost: 2000000, actualCost: 2000000, status: "Dibeli", boxNumber: "Kotak 3", notes: "Lengkap serum, night cream, lipstick" },
      { id: "h5", itemName: "Kue Tradisional & Buah Parsel", fromRole: "Wanita", category: "Makanan & Makanan Tradisional", estimatedCost: 1000000, actualCost: 950000, status: "Rencana", boxNumber: "Balasan 1", notes: "Jadah wajik & lapis legit" }
    ],
    guestList: [
      { id: "lg1", name: "Keluarga Besar Pak Broto (Paman Pria)", side: "Keluarga Pria", contact: "081234567890", count: 6, confirmed: true, notes: "Rombongan utama dari Bandung" },
      { id: "lg2", name: "Ibu Hj. Rahmawati & Pendamping", side: "Keluarga Wanita", contact: "081987654321", count: 4, confirmed: true, notes: "Tuan rumah" },
      { id: "lg3", name: "Ustadz H. Ahmad (Doa & Sambutan)", side: "Tamu Khusus", contact: "081555443322", count: 2, confirmed: true, notes: "Pemimpin doa acara" }
    ],
    rundownList: [
      { id: "r1", time: "09:30", activity: "Kedatangan Rombongan Keluarga Pria", personInCharge: "Sdr. Rian (PJ Penerima Tamu)", notes: "Penyambutan dengan kalungan bunga/snack" },
      { id: "r2", time: "10:00", activity: "Pembukaan oleh MC & Doa Pembuka", personInCharge: "MC Bpk. Sugeng", notes: "Suasana khidmat" },
      { id: "r3", time: "10:15", activity: "Sambutan & Maksud Kedatangan Pihak Pria", personInCharge: "Bpk. H. Broto (Perwakilan Pria)", notes: "Penyampaian niat meminang" },
      { id: "r4", time: "10:30", activity: "Jawaban & Penerimaan Pihak Wanita", personInCharge: "Bpk. H. Rahmat (Perwakilan Wanita)", notes: "Jawaban resmi dari pihak wanita" },
      { id: "r5", time: "10:45", activity: "Penyematan Cincin & Penyerahan Seserahan", personInCharge: "Ibu Kandung Pria & Wanita", notes: "Diiringi foto dokumentasi" },
      { id: "r6", time: "11:15", activity: "Doa Penutup & Foto Bersama", personInCharge: "Ustadz H. Ahmad", notes: "Sesi foto keluarga besar" },
      { id: "r7", time: "11:30", activity: "Ramah Tamah & Makan Siang Bersama", personInCharge: "Tim Catering", notes: "Prasmanan intimate" }
    ],
    budgetList: [
      { id: "lb1", itemName: "Sewa Backdrop & Dekorasi Minimalis Lamaran", category: "Dekorasi", allocated: 3500000, actual: 3500000, status: "Lunas", notes: "Paket backdrop rustic + lighting" },
      { id: "lb2", itemName: "Rias Kebaya & Makeup Lamaran Mempelai", category: "Rias & MUA", allocated: 2000000, actual: 2000000, status: "Lunas", notes: "Makeup hair do/hijab do" },
      { id: "lb3", itemName: "Prasmanan & Snack Box Lamaran", category: "Katering", allocated: 6000000, actual: 5800000, status: "Lunas", notes: "30 porsi prasmanan intimate" }
    ]
  }
};

function withTimeout<T>(promise: Promise<T>, ms: number = 2500): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Timeout")), ms))
  ]);
}

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  
  // Auth states
  const [user, setUser] = useState<any>(null);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [isSyncingWithGoogle, setIsSyncingWithGoogle] = useState(false);

  // Custom multi ID, PIN, and Password system states
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [authError, setAuthError] = useState("");
  const [dbConfigError, setDbConfigError] = useState<string | null>(null);
  const [loginId, setLoginId] = useState("");
  const [loginPin, setLoginPin] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [registerId, setRegisterId] = useState("");
  const [registerPin, setRegisterPin] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerOwnerName, setRegisterOwnerName] = useState("");
  const [registerPartnerName, setRegisterPartnerName] = useState("");
  const [registerWeddingDate, setRegisterWeddingDate] = useState("2027-07-05");
  const [registerBudget, setRegisterBudget] = useState(150000000);

  // Wedding instance states
  const [weddingId, setWeddingId] = useState<string>("");
  const [weddingDetails, setWeddingDetails] = useState<Wedding | null>(null);
  const [activeRole, setActiveRole] = useState<CustomRole | null>(null);

  // Operational states
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [kuaDocs, setKuaDocs] = useState<KUADocument[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [lamaranData, setLamaranData] = useState<LamaranData>(() => DEMO_OFFLINE_DATA.lamaranData);

  // Connection and bypass modes
  const [useOfflineMode, setUseOfflineMode] = useState(false);
  const [showOfflineBypass, setShowOfflineBypass] = useState(false);

  // Collapsible menu and theme custom states
  const [isMenuExpanded, setIsMenuExpanded] = useState(true);
  const [isThemeSetupOpen, setIsThemeSetupOpen] = useState(false);
  const [isEditingDate, setIsEditingDate] = useState(false);
  const [isEditingCalendarSettings, setIsEditingCalendarSettings] = useState(false);
  const [isDashboardCollapsed, setIsDashboardCollapsed] = useState(false);

  const [calendarEmail, setCalendarEmail] = useState(() => {
    return localStorage.getItem("wedding_calendar_email") || "mempelai@gmail.com";
  });
  const [calendarOwnerName, setCalendarOwnerName] = useState(() => {
    return localStorage.getItem("wedding_calendar_owner") || "Mempelai";
  });

  const [activePalette, setActivePalette] = useState(() => {
    const saved = localStorage.getItem("wedding_theme_palette");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return PALETTES[0];
  });

  const injectThemeStyles = () => {
    const p = activePalette;
    return `
      :root {
        --color-rose-50: ${p.colors[0]} !important;
        --color-rose-100: ${p.colors[1]} !important;
        --color-rose-200: ${p.colors[2]} !important;
        --color-rose-300: ${p.colors[3]} !important;
        --color-rose-400: ${p.colors[4]} !important;
        --color-rose-500: ${p.colors[5]} !important;
        --color-rose-600: ${p.colors[6]} !important;
        --color-rose-700: ${p.colors[7]} !important;
        --color-rose-800: ${p.colors[8]} !important;
        --color-rose-900: ${p.colors[9]} !important;

        --color-slate-50: ${p.bgColors[0]} !important;
        --color-slate-100: ${p.bgColors[1]} !important;
        --color-slate-200: ${p.bgColors[2]} !important;
      }
      body {
        background-color: ${p.bgColors[0]} !important;
      }
    `;
  };

  const handleSaveCalendarSettings = (email: string, name: string) => {
    setCalendarEmail(email);
    setCalendarOwnerName(name);
    localStorage.setItem("wedding_calendar_email", email);
    localStorage.setItem("wedding_calendar_owner", name);
    setIsEditingCalendarSettings(false);
  };

  const handleUpdateWeddingDate = async (newDate: string) => {
    if (!weddingDetails) return;
    const updated = { ...weddingDetails, weddingDate: newDate };
    setWeddingDetails(updated);

    try {
      await updateDoc(doc(db, "weddings", weddingId), { weddingDate: newDate });
    } catch (err) {
      console.error("Gagal mengupdate tanggal pernikahan:", err);
    }
  };

  const formatWeddingDateAndCountdown = (dateStr: string | undefined) => {
    if (!dateStr) return "Tanggal belum diatur";
    
    // Parse the date (assuming YYYY-MM-DD)
    const targetDate = new Date(dateStr);
    if (isNaN(targetDate.getTime())) return dateStr;

    // Format target date to Indonesian, e.g., "5 Juli 2027"
    const monthsId = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const day = targetDate.getDate();
    const month = monthsId[targetDate.getMonth()];
    const year = targetDate.getFullYear();
    const formattedDate = `${day} ${month} ${year}`;

    // Calculate countdown relative to current local date
    const today = new Date();
    // Reset hours to compare days exactly
    today.setHours(0, 0, 0, 0);
    const targetZero = new Date(targetDate);
    targetZero.setHours(0, 0, 0, 0);

    const diffTime = targetZero.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let countdownText = "";
    if (diffDays === 0) {
      countdownText = "Hari Ini! 🎉";
    } else if (diffDays < 0) {
      const positiveDays = Math.abs(diffDays);
      if (positiveDays < 30) {
        countdownText = `${positiveDays} Hari yang Lalu`;
      } else {
        const diffMonths = Math.floor(positiveDays / 30);
        countdownText = `${diffMonths} Bulan yang Lalu`;
      }
    } else {
      if (diffDays < 30) {
        countdownText = `${diffDays} Hari Lagi`;
      } else {
        // Calculate months and remaining days
        const diffMonths = Math.floor(diffDays / 30);
        const remainingDays = diffDays % 30;
        if (diffMonths >= 12) {
          const years = Math.floor(diffMonths / 12);
          const remainingMonths = diffMonths % 12;
          if (remainingMonths > 0) {
            countdownText = `${years} Tahun ${remainingMonths} Bulan Lagi`;
          } else {
            countdownText = `${years} Tahun Lagi`;
          }
        } else {
          if (remainingDays > 0) {
            countdownText = `${diffMonths} Bulan ${remainingDays} Hari Lagi`;
          } else {
            countdownText = `${diffMonths} Bulan Lagi`;
          }
        }
      }
    }

    return `${formattedDate} (${countdownText})`;
  }

  const getTabPermission = (tabId: string): "none" | "view" | "edit" => {
    if (!activeRole) return "edit";
    if (tabId === "notifications") return "view";
    const permKey = 
      tabId === "selected_vendors" ? "vendors" :
      tabId === "dashboard" ? "dashboard" :
      tabId === "vendors" ? "vendors" :
      tabId === "guests" ? "guests" :
      tabId === "kua" ? "kua" :
      tabId === "collaboration" ? "collaboration" : "dashboard";
    return activeRole.permissions[permKey as keyof typeof activeRole.permissions] || "none";
  };

  useEffect(() => {
    if (activeRole) {
      const currentPermission = getTabPermission(activeTab);
      if (currentPermission === "none") {
        const availableTab = TABS.find(tab => getTabPermission(tab.id) !== "none");
        if (availableTab) {
          setActiveTab(availableTab.id);
        }
      }
    }
  }, [activeRole, activeTab]);

  // Timer to show offline bypass options if cloud connection takes more than 1200ms
  useEffect(() => {
    let timer: any;
    if (loading) {
      timer = setTimeout(() => {
        setShowOfflineBypass(true);
      }, 1200);
    } else {
      setShowOfflineBypass(false);
    }
    return () => clearTimeout(timer);
  }, [loading]);

  const handleForceOffline = () => {
    setLoading(false);
    let idToUse = "";
    let pinToUse = loginPin;

    // Try to find the matching cached wedding ID based on the entered PIN
    if (pinToUse) {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("wedding_cache_weddingDetails_")) {
          const id = key.replace("wedding_cache_weddingDetails_", "");
          try {
            const detailsStr = localStorage.getItem(key);
            if (detailsStr) {
              const details = JSON.parse(detailsStr);
              if (details.pin === pinToUse) {
                idToUse = id;
                break;
              } else if (details.roles && Array.isArray(details.roles)) {
                const r = details.roles.find((r: any) => r.pin === pinToUse);
                if (r) {
                  idToUse = id;
                  break;
                }
              }
            }
          } catch (e) {}
        }
      }
    }

    // If empty, try to get from saved session
    if (!idToUse) {
      const savedSessionStr = localStorage.getItem("wedding_session");
      if (savedSessionStr) {
        try {
          const session = JSON.parse(savedSessionStr);
          idToUse = session.weddingId;
          pinToUse = session.pin;
        } catch (e) {}
      }
    }

    if (!idToUse) {
      // If still empty, fall back to demo
      idToUse = "anditias";
      pinToUse = "123456";
    }

    // Try to load cache
    const cachedDetailsStr = localStorage.getItem("wedding_cache_weddingDetails_" + idToUse);
    if (cachedDetailsStr) {
      try {
        const cachedDetails = JSON.parse(cachedDetailsStr);
        let matchedRole: CustomRole | null = null;
        let isOwner = idToUse === "anditias" || (cachedDetails && cachedDetails.pin === pinToUse);

        if (!isOwner && cachedDetails && cachedDetails.roles && Array.isArray(cachedDetails.roles)) {
          const found = cachedDetails.roles.find((r: any) => r.pin === pinToUse);
          if (found) {
            matchedRole = found;
          }
        }

        if (isOwner || matchedRole) {
          const cachedBudget = localStorage.getItem("wedding_cache_budgetItems_" + idToUse);
          if (cachedBudget) setBudgetItems(JSON.parse(cachedBudget));
          const cachedGuests = localStorage.getItem("wedding_cache_guests_" + idToUse);
          if (cachedGuests) setGuests(JSON.parse(cachedGuests));
          const cachedVendors = localStorage.getItem("wedding_cache_vendors_" + idToUse);
          if (cachedVendors) setVendors(JSON.parse(cachedVendors));
          const cachedKua = localStorage.getItem("wedding_cache_kuaDocs_" + idToUse);
          if (cachedKua) setKuaDocs(JSON.parse(cachedKua));
          const cachedNotif = localStorage.getItem("wedding_cache_notifications_" + idToUse);
          if (cachedNotif) setNotifications(JSON.parse(cachedNotif));
          const cachedTrans = localStorage.getItem("wedding_cache_transactions_" + idToUse);
          if (cachedTrans) setTransactions(JSON.parse(cachedTrans));

          setWeddingDetails(cachedDetails);
          setActiveRole(matchedRole);
          setWeddingId(idToUse);
          setUser({ uid: "offline-user", weddingId: idToUse });
          const session = { weddingId: idToUse, pin: pinToUse };
          localStorage.setItem("wedding_session", JSON.stringify(session));
          return;
        }
      } catch (e) {
        console.error("Gagal load cache offline:", e);
      }
    }

    // Default fallback to seed demo account if no cache exists
    if (idToUse === "anditias" || !cachedDetailsStr) {
      const session = { weddingId: "anditias", pin: "123456" };
      localStorage.setItem("wedding_session", JSON.stringify(session));
      localStorage.setItem("wedding_cache_weddingDetails_anditias", JSON.stringify(DEMO_OFFLINE_DATA.weddingDetails));
      localStorage.setItem("wedding_cache_budgetItems_anditias", JSON.stringify(DEMO_OFFLINE_DATA.budgetItems));
      localStorage.setItem("wedding_cache_guests_anditias", JSON.stringify(DEMO_OFFLINE_DATA.guests));
      localStorage.setItem("wedding_cache_vendors_anditias", JSON.stringify(DEMO_OFFLINE_DATA.vendors));
      localStorage.setItem("wedding_cache_kuaDocs_anditias", JSON.stringify(DEMO_OFFLINE_DATA.kuaDocs));
      localStorage.setItem("wedding_cache_notifications_anditias", JSON.stringify(DEMO_OFFLINE_DATA.notifications));
      localStorage.setItem("wedding_cache_transactions_anditias", JSON.stringify(DEMO_OFFLINE_DATA.transactions));

      setBudgetItems(DEMO_OFFLINE_DATA.budgetItems);
      setGuests(DEMO_OFFLINE_DATA.guests);
      setVendors(DEMO_OFFLINE_DATA.vendors);
      setKuaDocs(DEMO_OFFLINE_DATA.kuaDocs);
      setNotifications(DEMO_OFFLINE_DATA.notifications);
      setTransactions(DEMO_OFFLINE_DATA.transactions);
      setWeddingDetails(DEMO_OFFLINE_DATA.weddingDetails);
      setWeddingId("anditias");
      setUser({ uid: "offline-user", weddingId: "anditias" });
    }
  };

  // Monitor Auth Changes and Session Recovery
  useEffect(() => {
    const initializeAuthAndSession = async () => {
      try {
        setLoading(true);
        // Ensure anonymous sign in so we are authorized in security rules with a fast timeout
        let currentUser: any = null;
        try {
          currentUser = auth.currentUser;
          if (!currentUser) {
            currentUser = await withTimeout(anonymousSignIn(), 2500);
          }
        } catch (authErr) {
          console.warn("Gagal auth anonim saat inisialisasi (mungkin offline):", authErr);
        }

        // Proactive database existence probe check on startup
        try {
          await withTimeout(getDoc(doc(db, "weddings", "_probe_")), 1500);
        } catch (probeErr: any) {
          console.warn("Sistem mendeteksi status database cloud:", probeErr);
          const errMsg = probeErr?.message || String(probeErr);
          if (errMsg.includes("not found") || errMsg.includes("database") || errMsg.includes("Database") || errMsg.includes("project")) {
            setDbConfigError("Database cloud Firestore tidak ditemukan atau belum aktif. Aplikasi beralih ke Mode Lokal Offline.");
          }
        }

        const savedSessionStr = localStorage.getItem("wedding_session");
        if (savedSessionStr) {
          const session = JSON.parse(savedSessionStr);
          if (session.weddingId && session.pin) {
            // Verify session from firestore
            const docRef = doc(db, "weddings", session.weddingId);
            try {
              // Wrap getDoc with a fast timeout (2.5s) to avoid hanging
              const docSnap = await withTimeout(getDoc(docRef), 2500);
              if (docSnap.exists()) {
                const data = docSnap.data();
                if (data.pin === session.pin) {
                  setWeddingId(session.weddingId);
                  setUser({ uid: currentUser?.uid || "offline-user", weddingId: session.weddingId });
                  setLoading(false);
                  return;
                } else if (data.roles && Array.isArray(data.roles)) {
                  const matchingRole = data.roles.find((r: any) => r.pin === session.pin);
                  if (matchingRole) {
                    setWeddingId(session.weddingId);
                    setActiveRole(matchingRole);
                    setUser({ uid: currentUser?.uid || "offline-user", weddingId: session.weddingId });
                    setLoading(false);
                    return;
                  }
                }
              }
            } catch (firestoreErr: any) {
              console.warn("Gagal verifikasi cloud saat inisialisasi (menggunakan fallback lokal offline):", firestoreErr);
              const errMsg = firestoreErr?.message || String(firestoreErr);
              if (errMsg.includes("not found") || errMsg.includes("database") || errMsg.includes("Database") || errMsg.includes("Timeout") || errMsg.includes("timeout")) {
                setDbConfigError("Database cloud Firestore tidak ditemukan atau belum aktif. Aplikasi beralih ke Mode Lokal Offline.");
              }
              // Fallback to local storage cache if firestore is offline or fails
              const cachedDetailsStr = localStorage.getItem("wedding_cache_weddingDetails_" + session.weddingId);
              if (cachedDetailsStr) {
                const cachedDetails = JSON.parse(cachedDetailsStr);
                if (cachedDetails && cachedDetails.pin === session.pin) {
                  // Offline recovery success!
                  const cachedBudget = localStorage.getItem("wedding_cache_budgetItems_" + session.weddingId);
                  if (cachedBudget) setBudgetItems(JSON.parse(cachedBudget));
                  const cachedGuests = localStorage.getItem("wedding_cache_guests_" + session.weddingId);
                  if (cachedGuests) setGuests(JSON.parse(cachedGuests));
                  const cachedVendors = localStorage.getItem("wedding_cache_vendors_" + session.weddingId);
                  if (cachedVendors) setVendors(JSON.parse(cachedVendors));
                  const cachedKua = localStorage.getItem("wedding_cache_kuaDocs_" + session.weddingId);
                  if (cachedKua) setKuaDocs(JSON.parse(cachedKua));
                  const cachedNotif = localStorage.getItem("wedding_cache_notifications_" + session.weddingId);
                  if (cachedNotif) setNotifications(JSON.parse(cachedNotif));
                  const cachedTrans = localStorage.getItem("wedding_cache_transactions_" + session.weddingId);
                  if (cachedTrans) setTransactions(JSON.parse(cachedTrans));

                  setWeddingDetails(cachedDetails);
                  setWeddingId(session.weddingId);
                  setUser({ uid: "offline-user", weddingId: session.weddingId });
                  setLoading(false);
                  return;
                } else if (cachedDetails && cachedDetails.roles && Array.isArray(cachedDetails.roles)) {
                  const matchingRole = cachedDetails.roles.find((r: any) => r.pin === session.pin);
                  if (matchingRole) {
                    const cachedBudget = localStorage.getItem("wedding_cache_budgetItems_" + session.weddingId);
                    if (cachedBudget) setBudgetItems(JSON.parse(cachedBudget));
                    const cachedGuests = localStorage.getItem("wedding_cache_guests_" + session.weddingId);
                    if (cachedGuests) setGuests(JSON.parse(cachedGuests));
                    const cachedVendors = localStorage.getItem("wedding_cache_vendors_" + session.weddingId);
                    if (cachedVendors) setVendors(JSON.parse(cachedVendors));
                    const cachedKua = localStorage.getItem("wedding_cache_kuaDocs_" + session.weddingId);
                    if (cachedKua) setKuaDocs(JSON.parse(cachedKua));
                    const cachedNotif = localStorage.getItem("wedding_cache_notifications_" + session.weddingId);
                    if (cachedNotif) setNotifications(JSON.parse(cachedNotif));
                    const cachedTrans = localStorage.getItem("wedding_cache_transactions_" + session.weddingId);
                    if (cachedTrans) setTransactions(JSON.parse(cachedTrans));

                    setWeddingDetails(cachedDetails);
                    setActiveRole(matchingRole);
                    setWeddingId(session.weddingId);
                    setUser({ uid: "offline-user", weddingId: session.weddingId });
                    setLoading(false);
                    return;
                  }
                }
              } else if (session.weddingId === "anditias" && session.pin === "123456") {
                // Seed offline demo account if cache doesn't exist
                localStorage.setItem("wedding_cache_weddingDetails_anditias", JSON.stringify(DEMO_OFFLINE_DATA.weddingDetails));
                localStorage.setItem("wedding_cache_budgetItems_anditias", JSON.stringify(DEMO_OFFLINE_DATA.budgetItems));
                localStorage.setItem("wedding_cache_guests_anditias", JSON.stringify(DEMO_OFFLINE_DATA.guests));
                localStorage.setItem("wedding_cache_vendors_anditias", JSON.stringify(DEMO_OFFLINE_DATA.vendors));
                localStorage.setItem("wedding_cache_kuaDocs_anditias", JSON.stringify(DEMO_OFFLINE_DATA.kuaDocs));
                localStorage.setItem("wedding_cache_notifications_anditias", JSON.stringify(DEMO_OFFLINE_DATA.notifications));
                localStorage.setItem("wedding_cache_transactions_anditias", JSON.stringify(DEMO_OFFLINE_DATA.transactions));

                setBudgetItems(DEMO_OFFLINE_DATA.budgetItems);
                setGuests(DEMO_OFFLINE_DATA.guests);
                setVendors(DEMO_OFFLINE_DATA.vendors);
                setKuaDocs(DEMO_OFFLINE_DATA.kuaDocs);
                setNotifications(DEMO_OFFLINE_DATA.notifications);
                setTransactions(DEMO_OFFLINE_DATA.transactions);
                setWeddingDetails(DEMO_OFFLINE_DATA.weddingDetails);
                setWeddingId("anditias");
                setUser({ uid: "offline-user", weddingId: "anditias" });
                setLoading(false);
                return;
              }
            }
          }
          // If session invalid, clear it
          localStorage.removeItem("wedding_session");
        }
        setUser(null);
        setLoading(false);
      } catch (err) {
        console.error("Gagal inisialisasi sesi:", err);
        setUser(null);
        setLoading(false);
      }
    };

    initializeAuthAndSession();
  }, []);

  // Set up real-time listener for current wedding ID changes
  useEffect(() => {
    if (!weddingId || user?.uid === "offline-user") return;

    // 1. Listen to budget items
    const unsubBudget = onSnapshot(collection(db, "weddings", weddingId, "anggaran"), (snapshot) => {
      const items: BudgetItem[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && Object.keys(data).length > 1) {
          items.push({ id: doc.id, ...data } as BudgetItem);
        }
      });
      setBudgetItems(items);
      localStorage.setItem("wedding_cache_budgetItems_" + weddingId, JSON.stringify(items));
    }, (error) => {
      console.warn("Snapshot budget items error (offline?):", error);
    });

    // 2. Listen to guest lists
    const unsubGuests = onSnapshot(collection(db, "weddings", weddingId, "tamu"), (snapshot) => {
      const items: Guest[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && Object.keys(data).length > 1) {
          items.push({ id: doc.id, ...data } as Guest);
        }
      });
      setGuests(items);
      localStorage.setItem("wedding_cache_guests_" + weddingId, JSON.stringify(items));
    }, (error) => {
      console.warn("Snapshot guests error (offline?):", error);
    });

    // 3. Listen to vendors
    const unsubVendors = onSnapshot(collection(db, "weddings", weddingId, "vendors"), (snapshot) => {
      const items: Vendor[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && Object.keys(data).length > 1) {
          items.push({ id: doc.id, ...data } as Vendor);
        }
      });
      setVendors(items);
      localStorage.setItem("wedding_cache_vendors_" + weddingId, JSON.stringify(items));
    }, (error) => {
      console.warn("Snapshot vendors error (offline?):", error);
    });

    // 4. Listen to KUA Documents
    const unsubKua = onSnapshot(collection(db, "weddings", weddingId, "dokumenKUA"), (snapshot) => {
      const items: KUADocument[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && Object.keys(data).length > 1) {
          items.push({ id: doc.id, ...data } as KUADocument);
        }
      });
      setKuaDocs(items);
      localStorage.setItem("wedding_cache_kuaDocs_" + weddingId, JSON.stringify(items));
    }, (error) => {
      console.warn("Snapshot KUA documents error (offline?):", error);
    });

    // 5. Listen to notifications
    const unsubNotif = onSnapshot(collection(db, "weddings", weddingId, "notifikasi"), (snapshot) => {
      const items: NotificationItem[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && Object.keys(data).length > 1) {
          items.push({ id: doc.id, ...data } as NotificationItem);
        }
      });
      // Sort newest notifications first
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(items);
      localStorage.setItem("wedding_cache_notifications_" + weddingId, JSON.stringify(items));
    }, (error) => {
      console.warn("Snapshot notifications error (offline?):", error);
    });

    // 6. Listen to Wedding details
    const unsubWedding = onSnapshot(doc(db, "weddings", weddingId), (docSnapshot) => {
      if (docSnapshot.exists()) {
        const details = { id: docSnapshot.id, ...docSnapshot.data() } as Wedding;
        setWeddingDetails(details);
        localStorage.setItem("wedding_cache_weddingDetails_" + weddingId, JSON.stringify(details));

        // Real-time permission sync for Custom Role sessions
        if (activeRole) {
          const matchingRole = details.roles?.find(r => r.id === activeRole.id);
          if (matchingRole) {
            setActiveRole(matchingRole);
          } else {
            // Role was deleted! Logout sessions immediately
            handleLogout();
          }
        }
      }
    }, (error) => {
      console.warn("Snapshot wedding details error (offline?):", error);
    });

    // 7. Listen to transaction list
    const unsubTransactions = onSnapshot(collection(db, "weddings", weddingId, "transaksi"), (snapshot) => {
      const items: Transaction[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && Object.keys(data).length > 1) {
          items.push({ id: doc.id, ...data } as Transaction);
        }
      });
      setTransactions(items);
      localStorage.setItem("wedding_cache_transactions_" + weddingId, JSON.stringify(items));
    }, (error) => {
      console.warn("Snapshot transactions error (offline?):", error);
    });

    // 8. Listen to Lamaran Data
    const unsubLamaran = onSnapshot(doc(db, "weddings", weddingId, "lamaran", "main"), (docSnapshot) => {
      if (docSnapshot.exists()) {
        const data = docSnapshot.data() as LamaranData;
        setLamaranData(data);
        localStorage.setItem("wedding_cache_lamaranData_" + weddingId, JSON.stringify(data));
      }
    }, (error) => {
      console.warn("Snapshot lamaran error (offline?):", error);
    });

    return () => {
      unsubBudget();
      unsubGuests();
      unsubVendors();
      unsubKua();
      unsubNotif();
      unsubWedding();
      unsubTransactions();
      unsubLamaran();
    };
  }, [weddingId]);

  interface LocalWeddingData {
    weddingDetails: Wedding;
    budgetItems: BudgetItem[];
    guests: Guest[];
    vendors: Vendor[];
    kuaDocs: KUADocument[];
    notifications: NotificationItem[];
  }

  const handleCreateWedding = async (
    idInput: string,
    pinInput: string,
    ownerNameInput: string,
    partnerNameInput: string,
    dateInput: string,
    budgetInput: number
  ) => {
    try {
      setLoading(true);
      setAuthError("");

      const cleanedId = idInput.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
      if (!cleanedId) {
        setAuthError("ID Pernikahan tidak valid! Gunakan hanya huruf, angka, strip, atau underscore.");
        setLoading(false);
        return;
      }

      if (pinInput.length !== 6 || !/^\d+$/.test(pinInput)) {
        setAuthError("PIN harus berupa 6 digit angka!");
        setLoading(false);
        return;
      }

      // Check if already exists in Firestore with a fast timeout
      const docRef = doc(db, "weddings", cleanedId);
      const docSnap = await withTimeout(getDoc(docRef), 2500);
      if (docSnap.exists()) {
        setAuthError("ID Pernikahan ini sudah terdaftar! Silakan gunakan ID lain.");
        setLoading(false);
        return;
      }

      // Make sure we have a valid anonymous sign-in session with a quick timeout
      let currentUser: any = null;
      try {
        currentUser = auth.currentUser;
        if (!currentUser) {
          currentUser = await withTimeout(anonymousSignIn(), 2500);
        }
      } catch (authErr) {
        console.warn("Gagal auth anonim saat pendaftaran (mungkin offline):", authErr);
      }

      // Create new Wedding Document
      const newWedding: Wedding = {
        id: cleanedId,
        ownerEmail: "",
        partnerEmail: "",
        weddingDate: dateInput,
        ownerName: ownerNameInput || "Calon Pengantin Pria",
        partnerName: partnerNameInput || "Calon Pengantin Wanita",
        budgetTotal: budgetInput,
        createdAt: new Date().toISOString(),
        pin: pinInput
      };

      await withTimeout(setDoc(docRef, newWedding), 2500);

      // Seed default blank KUA checklists with 0 dummy notes
      const defaultKua: KUADocument[] = [
        { id: "k1", name: "Surat Pengantar RT/RW (Model N1)", requiredFor: "Bersama", status: "Belum Ada", isEncrypted: false, notes: "", updatedAt: new Date().toISOString().split('T')[0] },
        { id: "k2", name: "Surat Persetujuan Mempelai (Model N4)", requiredFor: "Bersama", status: "Belum Ada", isEncrypted: false, notes: "", updatedAt: new Date().toISOString().split('T')[0] },
        { id: "k3", name: "Pasfoto Ukuran 2x3 & 4x6 Latar Biru", requiredFor: "Bersama", status: "Belum Ada", isEncrypted: false, notes: "", updatedAt: new Date().toISOString().split('T')[0] }
      ];
      for (const item of defaultKua) {
        await setDoc(doc(db, "weddings", cleanedId, "dokumenKUA", item.id), item);
      }

      // Seed welcome notification
      const welcomeNotif: NotificationItem = {
        id: "welcome",
        title: "Selamat Datang!",
        message: "Rencana pernikahan Anda berhasil dibuat. Kelola anggaran, tamu, dan vendor secara real-time lintas perangkat!",
        type: "system",
        createdAt: new Date().toLocaleTimeString(),
        read: false
      };
      await setDoc(doc(db, "weddings", cleanedId, "notifikasi", welcomeNotif.id), welcomeNotif);

      // Save session to localStorage
      const session = { weddingId: cleanedId, pin: pinInput };
      localStorage.setItem("wedding_session", JSON.stringify(session));

      setWeddingId(cleanedId);
      setUser({ uid: currentUser.uid, weddingId: cleanedId });
      setLoading(false);
    } catch (err: any) {
      console.error("Gagal membuat rencana pernikahan (Mencoba fallback offline):", err);
      const errMsg = err?.message || String(err);
      if (errMsg.includes("not found") || errMsg.includes("database") || errMsg.includes("Database") || errMsg.includes("Timeout") || errMsg.includes("timeout")) {
        setDbConfigError("Database cloud Firestore tidak ditemukan atau belum aktif. Aplikasi beralih ke Mode Lokal Offline.");
      }
      try {
        const cleanedId = idInput.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
        if (!cleanedId) {
          setAuthError("ID Pernikahan tidak valid! Gunakan hanya huruf, angka, strip, atau underscore.");
          setLoading(false);
          return;
        }

        const newWedding: Wedding = {
          id: cleanedId,
          ownerEmail: "",
          partnerEmail: "",
          weddingDate: dateInput,
          ownerName: ownerNameInput || "Calon Pengantin Pria",
          partnerName: partnerNameInput || "Calon Pengantin Wanita",
          budgetTotal: budgetInput,
          createdAt: new Date().toISOString(),
          pin: pinInput
        };

        // Cache details locally
        localStorage.setItem("wedding_cache_weddingDetails_" + cleanedId, JSON.stringify(newWedding));
        
        // Seed default blank KUA checklists offline
        const defaultKua: KUADocument[] = [
          { id: "k1", name: "Surat Pengantar RT/RW (Model N1)", requiredFor: "Bersama", status: "Belum Ada", isEncrypted: false, notes: "", updatedAt: new Date().toISOString().split('T')[0] },
          { id: "k2", name: "Surat Persetujuan Mempelai (Model N4)", requiredFor: "Bersama", status: "Belum Ada", isEncrypted: false, notes: "", updatedAt: new Date().toISOString().split('T')[0] },
          { id: "k3", name: "Pasfoto Ukuran 2x3 & 4x6 Latar Biru", requiredFor: "Bersama", status: "Belum Ada", isEncrypted: false, notes: "", updatedAt: new Date().toISOString().split('T')[0] }
        ];
        localStorage.setItem("wedding_cache_kuaDocs_" + cleanedId, JSON.stringify(defaultKua));

        // Seed welcome notification offline
        const welcomeNotif: NotificationItem[] = [{
          id: "welcome",
          title: "Selamat Datang Offline!",
          message: "Rencana pernikahan Anda berhasil dibuat secara lokal di perangkat ini karena kegagalan koneksi cloud.",
          type: "system",
          createdAt: new Date().toLocaleTimeString(),
          read: false
        }];
        localStorage.setItem("wedding_cache_notifications_" + cleanedId, JSON.stringify(welcomeNotif));

        const session = { weddingId: cleanedId, pin: pinInput };
        localStorage.setItem("wedding_session", JSON.stringify(session));

        setBudgetItems([]);
        setGuests([]);
        setVendors([]);
        setKuaDocs(defaultKua);
        setNotifications(welcomeNotif);
        setWeddingDetails(newWedding);
        setWeddingId(cleanedId);
        setUser({ uid: "offline-user", weddingId: cleanedId });
        setLoading(false);
        alert("Gagal terhubung ke database cloud. Rencana pernikahan Anda berhasil dibuat secara lokal (Offline Mode).");
      } catch (offlineErr) {
        setAuthError("Gagal menghubungkan ke database cloud. Periksa koneksi Anda.");
        setLoading(false);
      }
    }
  };

  const handleLoginWedding = async (pinInput: string) => {
    const cleanedPin = pinInput.trim();
    try {
      setLoading(true);
      setAuthError("");

      if (!cleanedPin) {
        setAuthError("Silakan masukkan PIN Akses!");
        setLoading(false);
        return;
      }

      if (cleanedPin.length !== 6 || !/^\d+$/.test(cleanedPin)) {
        setAuthError("PIN harus berupa 6 digit angka!");
        setLoading(false);
        return;
      }

      // 1. Check Offline Mode or fallback scan of localStorage keys
      if (useOfflineMode) {
        let foundWeddingId: string | null = null;
        let foundDetails: Wedding | null = null;
        let foundRole: CustomRole | null = null;

        // Scan localStorage keys for cached wedding details
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith("wedding_cache_weddingDetails_")) {
            const id = key.replace("wedding_cache_weddingDetails_", "");
            try {
              const detailsStr = localStorage.getItem(key);
              if (detailsStr) {
                const details = JSON.parse(detailsStr) as Wedding;
                if (details.pin === cleanedPin) {
                  foundWeddingId = id;
                  foundDetails = details;
                  foundRole = null;
                  break;
                } else if (details.roles && Array.isArray(details.roles)) {
                  const r = details.roles.find((r: any) => r.pin === cleanedPin);
                  if (r) {
                    foundWeddingId = id;
                    foundDetails = details;
                    foundRole = r;
                    break;
                  }
                }
              }
            } catch (e) {
              console.error("Gagal membaca cache offline:", e);
            }
          }
        }

        if (foundWeddingId && foundDetails) {
          const cachedBudget = localStorage.getItem("wedding_cache_budgetItems_" + foundWeddingId);
          if (cachedBudget) setBudgetItems(JSON.parse(cachedBudget));
          const cachedGuests = localStorage.getItem("wedding_cache_guests_" + foundWeddingId);
          if (cachedGuests) setGuests(JSON.parse(cachedGuests));
          const cachedVendors = localStorage.getItem("wedding_cache_vendors_" + foundWeddingId);
          if (cachedVendors) setVendors(JSON.parse(cachedVendors));
          const cachedKua = localStorage.getItem("wedding_cache_kuaDocs_" + foundWeddingId);
          if (cachedKua) setKuaDocs(JSON.parse(cachedKua));
          const cachedNotif = localStorage.getItem("wedding_cache_notifications_" + foundWeddingId);
          if (cachedNotif) setNotifications(JSON.parse(cachedNotif));

          setWeddingDetails(foundDetails);
          setActiveRole(foundRole);
          setWeddingId(foundWeddingId);
          setUser({ uid: "offline-user", weddingId: foundWeddingId });
          
          const session = { weddingId: foundWeddingId, pin: cleanedPin };
          localStorage.setItem("wedding_session", JSON.stringify(session));
          setLoading(false);
          return;
        }

        // Demo account fallback offline
        if (cleanedPin === "123456") {
          const session = { weddingId: "anditias", pin: "123456" };
          localStorage.setItem("wedding_session", JSON.stringify(session));
          localStorage.setItem("wedding_cache_weddingDetails_anditias", JSON.stringify(DEMO_OFFLINE_DATA.weddingDetails));
          localStorage.setItem("wedding_cache_budgetItems_anditias", JSON.stringify(DEMO_OFFLINE_DATA.budgetItems));
          localStorage.setItem("wedding_cache_guests_anditias", JSON.stringify(DEMO_OFFLINE_DATA.guests));
          localStorage.setItem("wedding_cache_vendors_anditias", JSON.stringify(DEMO_OFFLINE_DATA.vendors));
          localStorage.setItem("wedding_cache_kuaDocs_anditias", JSON.stringify(DEMO_OFFLINE_DATA.kuaDocs));
          localStorage.setItem("wedding_cache_notifications_anditias", JSON.stringify(DEMO_OFFLINE_DATA.notifications));

          setBudgetItems(DEMO_OFFLINE_DATA.budgetItems);
          setGuests(DEMO_OFFLINE_DATA.guests);
          setVendors(DEMO_OFFLINE_DATA.vendors);
          setKuaDocs(DEMO_OFFLINE_DATA.kuaDocs);
          setNotifications(DEMO_OFFLINE_DATA.notifications);
          setWeddingDetails(DEMO_OFFLINE_DATA.weddingDetails);
          setActiveRole(null);
          setWeddingId("anditias");
          setUser({ uid: "offline-user", weddingId: "anditias" });
          setLoading(false);
          return;
        }

        setAuthError("Data offline untuk PIN ini tidak ditemukan! Silakan masuk menggunakan Mode Cloud terlebih dahulu.");
        setLoading(false);
        return;
      }

      // 2. Cloud Mode: query weddings collection
      let currentUser: any = null;
      try {
        currentUser = auth.currentUser;
        if (!currentUser) {
          currentUser = await withTimeout(anonymousSignIn(), 1500);
        }
      } catch (authErr) {
        console.warn("Gagal auth anonim saat login (mungkin offline):", authErr);
      }

      let foundId: string | null = null;
      let foundData: Wedding | null = null;
      let foundRole: CustomRole | null = null;

      // Fast Index Query 1: Find by main admin PIN directly (highly performant)
      try {
        const qAdmin = query(collection(db, "weddings"), where("pin", "==", cleanedPin));
        const adminSnap = await withTimeout(getDocs(qAdmin), 3000);
        if (!adminSnap.empty) {
          const docSnap = adminSnap.docs[0];
          foundId = docSnap.id;
          foundData = docSnap.data() as Wedding;
          foundRole = null;
        }
      } catch (adminErr) {
        console.warn("Gagal query Admin PIN:", adminErr);
      }

      // Fast Index Query 2: Find by role PIN using array-contains (if not found by Admin PIN)
      if (!foundId) {
        try {
          const qRole = query(collection(db, "weddings"), where("rolePins", "array-contains", cleanedPin));
          const roleSnap = await withTimeout(getDocs(qRole), 3000);
          if (!roleSnap.empty) {
            const docSnap = roleSnap.docs[0];
            foundId = docSnap.id;
            foundData = docSnap.data() as Wedding;
            if (foundData.roles) {
              foundRole = foundData.roles.find((r: any) => r.pin === cleanedPin) || null;
            }
          }
        } catch (roleErr) {
          console.warn("Gagal query collaborator PIN:", roleErr);
        }
      }

      // Backwards Compatibility Fallback: Scan full collection ONLY if previous optimized queries didn't find anything
      if (!foundId) {
        try {
          const weddingsSnap = await withTimeout(getDocs(collection(db, "weddings")), 4000);
          weddingsSnap.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.pin === cleanedPin) {
              foundId = docSnap.id;
              foundData = data as Wedding;
              foundRole = null;
            } else if (data.roles && Array.isArray(data.roles)) {
              const r = data.roles.find((r: any) => r.pin === cleanedPin);
              if (r) {
                foundId = docSnap.id;
                foundData = data as Wedding;
                foundRole = r;
              }
            }
          });
        } catch (fallbackErr) {
          console.warn("Fallback full collection scan failed or timed out:", fallbackErr);
        }
      }

      if (foundId && foundData) {
        const session = { weddingId: foundId, pin: cleanedPin };
        localStorage.setItem("wedding_session", JSON.stringify(session));

        setWeddingDetails(foundData);
        setActiveRole(foundRole);
        setWeddingId(foundId);
        setUser({ uid: currentUser?.uid || "offline-user", weddingId: foundId });
        setLoading(false);
        return;
      }

      // Demo fallback if cloud did not find the PIN
      if (cleanedPin === "123456") {
        const session = { weddingId: "anditias", pin: "123456" };
        localStorage.setItem("wedding_session", JSON.stringify(session));
        localStorage.setItem("wedding_cache_weddingDetails_anditias", JSON.stringify(DEMO_OFFLINE_DATA.weddingDetails));
        localStorage.setItem("wedding_cache_budgetItems_anditias", JSON.stringify(DEMO_OFFLINE_DATA.budgetItems));
        localStorage.setItem("wedding_cache_guests_anditias", JSON.stringify(DEMO_OFFLINE_DATA.guests));
        localStorage.setItem("wedding_cache_vendors_anditias", JSON.stringify(DEMO_OFFLINE_DATA.vendors));
        localStorage.setItem("wedding_cache_kuaDocs_anditias", JSON.stringify(DEMO_OFFLINE_DATA.kuaDocs));
        localStorage.setItem("wedding_cache_notifications_anditias", JSON.stringify(DEMO_OFFLINE_DATA.notifications));

        setBudgetItems(DEMO_OFFLINE_DATA.budgetItems);
        setGuests(DEMO_OFFLINE_DATA.guests);
        setVendors(DEMO_OFFLINE_DATA.vendors);
        setKuaDocs(DEMO_OFFLINE_DATA.kuaDocs);
        setNotifications(DEMO_OFFLINE_DATA.notifications);
        setWeddingDetails(DEMO_OFFLINE_DATA.weddingDetails);
        setWeddingId("anditias");
        setUser({ uid: "offline-user", weddingId: "anditias" });
        setLoading(false);
        return;
      }

      setAuthError("PIN tidak terdaftar! Silakan periksa kembali PIN Anda atau hubungi pasangan Anda (Admin) untuk konfirmasi.");
      setLoading(false);
    } catch (err: any) {
      console.error("Gagal masuk ke rencana pernikahan:", err);
      const errMsg = err?.message || String(err);
      if (errMsg.includes("not found") || errMsg.includes("database") || errMsg.includes("Database") || errMsg.includes("Timeout") || errMsg.includes("timeout")) {
        setDbConfigError("Database cloud Firestore tidak ditemukan atau belum aktif. Aplikasi beralih ke Mode Lokal Offline.");
      }
      
      // Resilient Fallback: scan local cache if cloud fails, to prevent locking out offline users
      let foundWeddingId: string | null = null;
      let foundDetails: Wedding | null = null;
      let foundRole: CustomRole | null = null;

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("wedding_cache_weddingDetails_")) {
          const id = key.replace("wedding_cache_weddingDetails_", "");
          try {
            const detailsStr = localStorage.getItem(key);
            if (detailsStr) {
              const details = JSON.parse(detailsStr) as Wedding;
              if (details.pin === cleanedPin) {
                foundWeddingId = id;
                foundDetails = details;
                foundRole = null;
                break;
              } else if (details.roles && Array.isArray(details.roles)) {
                const r = details.roles.find((r: any) => r.pin === cleanedPin);
                if (r) {
                  foundWeddingId = id;
                  foundDetails = details;
                  foundRole = r;
                  break;
                }
              }
            }
          } catch (e) {}
        }
      }

      if (foundWeddingId && foundDetails) {
        const cachedBudget = localStorage.getItem("wedding_cache_budgetItems_" + foundWeddingId);
        if (cachedBudget) setBudgetItems(JSON.parse(cachedBudget));
        const cachedGuests = localStorage.getItem("wedding_cache_guests_" + foundWeddingId);
        if (cachedGuests) setGuests(JSON.parse(cachedGuests));
        const cachedVendors = localStorage.getItem("wedding_cache_vendors_" + foundWeddingId);
        if (cachedVendors) setVendors(JSON.parse(cachedVendors));
        const cachedKua = localStorage.getItem("wedding_cache_kuaDocs_" + foundWeddingId);
        if (cachedKua) setKuaDocs(JSON.parse(cachedKua));
        const cachedNotif = localStorage.getItem("wedding_cache_notifications_" + foundWeddingId);
        if (cachedNotif) setNotifications(JSON.parse(cachedNotif));

        setWeddingDetails(foundDetails);
        setActiveRole(foundRole);
        setWeddingId(foundWeddingId);
        setUser({ uid: "offline-user", weddingId: foundWeddingId });
        
        const session = { weddingId: foundWeddingId, pin: cleanedPin };
        localStorage.setItem("wedding_session", JSON.stringify(session));
        setLoading(false);
        alert("Terhubung dalam Mode Offline karena tidak dapat menjangkau database cloud.");
        return;
      }

      // Demo fallback if everything offline and pin is demo
      if (cleanedPin === "123456") {
        const session = { weddingId: "anditias", pin: "123456" };
        localStorage.setItem("wedding_session", JSON.stringify(session));
        localStorage.setItem("wedding_cache_weddingDetails_anditias", JSON.stringify(DEMO_OFFLINE_DATA.weddingDetails));
        localStorage.setItem("wedding_cache_budgetItems_anditias", JSON.stringify(DEMO_OFFLINE_DATA.budgetItems));
        localStorage.setItem("wedding_cache_guests_anditias", JSON.stringify(DEMO_OFFLINE_DATA.guests));
        localStorage.setItem("wedding_cache_vendors_anditias", JSON.stringify(DEMO_OFFLINE_DATA.vendors));
        localStorage.setItem("wedding_cache_kuaDocs_anditias", JSON.stringify(DEMO_OFFLINE_DATA.kuaDocs));
        localStorage.setItem("wedding_cache_notifications_anditias", JSON.stringify(DEMO_OFFLINE_DATA.notifications));

        setBudgetItems(DEMO_OFFLINE_DATA.budgetItems);
        setGuests(DEMO_OFFLINE_DATA.guests);
        setVendors(DEMO_OFFLINE_DATA.vendors);
        setKuaDocs(DEMO_OFFLINE_DATA.kuaDocs);
        setNotifications(DEMO_OFFLINE_DATA.notifications);
        setWeddingDetails(DEMO_OFFLINE_DATA.weddingDetails);
        setWeddingId("anditias");
        setUser({ uid: "offline-user", weddingId: "anditias" });
        setLoading(false);
        alert("Terhubung dalam Mode Demo secara offline.");
        return;
      }

      setAuthError("Gagal menghubungkan ke database cloud. Silakan centang 'Bekerja Offline' di bawah untuk menggunakan mode lokal atau hubungi Admin.");
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem("wedding_session");
    setWeddingId("");
    setUser(null);
    setWeddingDetails(null);
    setActiveRole(null);
    setBudgetItems([]);
    setGuests([]);
    setVendors([]);
    setKuaDocs([]);
    setNotifications([]);
    try {
      await logoutUser();
    } catch (e) {
      console.warn("Sesi Firebase logout gagal", e);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const result = await googleSignIn();
      if (result && result.accessToken) {
        setGoogleAccessToken(result.accessToken);
      }
    } catch (err) {
      console.error("Gagal menghubungkan Google Calendar:", err);
    }
  };

  const handleUpdatePartnerEmail = async (email: string) => {
    if (!weddingId) return;
    try {
      await updateDoc(doc(db, "weddings", weddingId), { partnerEmail: email });
    } catch (err) {
      console.error("Gagal memperbarui email pasangan:", err);
    }
  };

  const handleUpdateRoles = async (newRoles: CustomRole[]) => {
    if (!weddingId) return;
    try {
      const pins = newRoles.map(r => r.pin).filter(p => !!p);
      await updateDoc(doc(db, "weddings", weddingId), { 
        roles: newRoles,
        rolePins: pins
      });
      if (weddingDetails) {
        const updatedDetails = { ...weddingDetails, roles: newRoles, rolePins: pins };
        setWeddingDetails(updatedDetails);
        localStorage.setItem("wedding_cache_weddingDetails_" + weddingId, JSON.stringify(updatedDetails));
      }
    } catch (err) {
      console.error("Gagal memperbarui daftar PIN ID login kolaborasi:", err);
    }
  };

  const handleJoinWeddingId = async (id: string) => {
    try {
      const cleanedId = id.trim().toLowerCase();
      if (!cleanedId) return;

      const docSnap = await getDoc(doc(db, "weddings", cleanedId));
      if (docSnap.exists()) {
        const data = docSnap.data();
        const pinPrompt = prompt("Masukkan PIN 6 Digit untuk Wedding ID ini:");
        const passwordPrompt = prompt("Masukkan Password untuk Wedding ID ini:");
        
        if (data.pin === pinPrompt && data.password === passwordPrompt) {
          const session = { weddingId: cleanedId, pin: pinPrompt, password: passwordPrompt };
          localStorage.setItem("wedding_session", JSON.stringify(session));
          setWeddingId(cleanedId);
          setUser({ uid: "cloud-anonymous-session", weddingId: cleanedId });
          alert("Berhasil terhubung ke database pernikahan pasangan Anda!");
        } else {
          alert("PIN atau Password salah!");
        }
      } else {
        alert("ID pernikahan tidak ditemukan. Pastikan kodenya benar.");
      }
    } catch (err) {
      alert("Kesalahan pencarian database.");
    }
  };

  const handleCreateNewWedding = () => {
    const confirmNew = window.confirm("Apakah Anda ingin keluar dari rencana saat ini dan diarahkan ke layar pembuatan rencana pernikahan baru?");
    if (confirmNew) {
      handleLogout();
    }
  };

  // Sync to Google Calendar using Google API OAuth token!
  const syncToGoogleCalendar = async (title: string, date: string, description: string): Promise<boolean> => {
    if (!googleAccessToken) {
      return false;
    }
    try {
      setIsSyncingWithGoogle(true);
      const res = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${googleAccessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          summary: title,
          description: description,
          start: { date: date },
          end: { date: date }
        })
      });

      if (res.ok) {
        // Record log notification
        const newNotif: NotificationItem = {
          id: crypto.randomUUID(),
          title: "Sinkronisasi Sukses",
          message: `Pertemuan/Cicilan "${title}" disinkronkan ke ponsel Anda pada Google Calendar!`,
          type: "system",
          createdAt: new Date().toLocaleTimeString(),
          read: false
        };
        await setDoc(doc(db, "weddings", weddingId, "notifikasi", newNotif.id), newNotif);
        return true;
      } else {
        const errDetail = await res.json();
        console.error("Calendar sync error payload:", errDetail);
        return false;
      }
    } catch (err) {
      console.error("Gagal sinkronisasi Google Calendar:", err);
      return false;
    } finally {
      setIsSyncingWithGoogle(false);
    }
  };

  // Firestore update wrappers to reflect real-time cloud operations
  const handleUpdateBudgetItems = async (items: BudgetItem[]) => {
    try {
      setBudgetItems(items);
      localStorage.setItem("wedding_cache_budgetItems_" + weddingId, JSON.stringify(items));

      if (user?.uid !== "offline-user" && navigator.onLine) {
        const currentItems = budgetItems;
        const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
        for (const item of deleted) {
          await deleteDoc(doc(db, "weddings", weddingId, "anggaran", item.id));
        }

        for (const item of items) {
          await setDoc(doc(db, "weddings", weddingId, "anggaran", item.id), item);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateTransactions = async (items: Transaction[]) => {
    try {
      setTransactions(items);
      localStorage.setItem("wedding_cache_transactions_" + weddingId, JSON.stringify(items));

      if (user?.uid !== "offline-user" && navigator.onLine) {
        const currentItems = transactions;
        const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
        for (const item of deleted) {
          await deleteDoc(doc(db, "weddings", weddingId, "transaksi", item.id));
        }

        for (const item of items) {
          await setDoc(doc(db, "weddings", weddingId, "transaksi", item.id), item);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateGuests = async (items: Guest[]) => {
    try {
      setGuests(items);
      localStorage.setItem("wedding_cache_guests_" + weddingId, JSON.stringify(items));

      if (user?.uid !== "offline-user" && navigator.onLine) {
        const currentItems = guests;
        const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
        for (const item of deleted) {
          await deleteDoc(doc(db, "weddings", weddingId, "tamu", item.id));
        }

        for (const item of items) {
          await setDoc(doc(db, "weddings", weddingId, "tamu", item.id), item);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateVendors = async (items: Vendor[]) => {
    try {
      setVendors(items);
      localStorage.setItem("wedding_cache_vendors_" + weddingId, JSON.stringify(items));

      if (user?.uid !== "offline-user" && navigator.onLine) {
        const currentItems = vendors;
        
        // Look for vendor status changes to notify instantly
        const changedStatusVendors = items.filter(ni => {
          const original = currentItems.find(ci => ci.id === ni.id);
          return original && original.status !== ni.status;
        });

        for (const item of changedStatusVendors) {
          const notification: NotificationItem = {
            id: crypto.randomUUID(),
            title: "Status Vendor Diperbarui",
            message: `Vendor "${item.name}" kini berubah status kerja sama menjadi: "${item.status}"`,
            type: "vendor",
            createdAt: new Date().toLocaleTimeString(),
            read: false
          };
          const updatedNotifs = [notification, ...notifications];
          setNotifications(updatedNotifs);
          localStorage.setItem("wedding_cache_notifications_" + weddingId, JSON.stringify(updatedNotifs));

          await setDoc(doc(db, "weddings", weddingId, "notifikasi", notification.id), notification);
        }

        const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
        for (const item of deleted) {
          await deleteDoc(doc(db, "weddings", weddingId, "vendors", item.id));
        }

        for (const item of items) {
          await setDoc(doc(db, "weddings", weddingId, "vendors", item.id), item);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateDocuments = async (items: KUADocument[]) => {
    try {
      setKuaDocs(items);
      localStorage.setItem("wedding_cache_kuaDocs_" + weddingId, JSON.stringify(items));

      if (user?.uid !== "offline-user" && navigator.onLine) {
        const currentItems = kuaDocs;
        const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
        for (const item of deleted) {
          await deleteDoc(doc(db, "weddings", weddingId, "dokumenKUA", item.id));
        }

        for (const item of items) {
          await setDoc(doc(db, "weddings", weddingId, "dokumenKUA", item.id), item);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateLamaranData = async (newData: LamaranData) => {
    try {
      setLamaranData(newData);
      localStorage.setItem("wedding_cache_lamaranData_" + weddingId, JSON.stringify(newData));

      if (weddingId && user?.uid !== "offline-user" && navigator.onLine) {
        await setDoc(doc(db, "weddings", weddingId, "lamaran", "main"), newData, { merge: true });
      }
    } catch (err) {
      console.error("Gagal update lamaran data:", err);
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    try {
      const updatedNotifs = notifications.map(n => n.id === id ? { ...n, read: true } : n);
      setNotifications(updatedNotifs);
      localStorage.setItem("wedding_cache_notifications_" + weddingId, JSON.stringify(updatedNotifs));

      if (user?.uid !== "offline-user" && navigator.onLine) {
        await updateDoc(doc(db, "weddings", weddingId, "notifikasi", id), { read: true });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAllNotif = async () => {
    try {
      setNotifications([]);
      localStorage.setItem("wedding_cache_notifications_" + weddingId, JSON.stringify([]));

      if (user?.uid !== "offline-user" && navigator.onLine) {
        for (const n of notifications) {
          await deleteDoc(doc(db, "weddings", weddingId, "notifikasi", n.id));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateTotalBudget = async (total: number) => {
    if (!weddingDetails) return;
    const updated = { ...weddingDetails, budgetTotal: total };
    setWeddingDetails(updated);
    localStorage.setItem("wedding_cache_weddingDetails_" + weddingId, JSON.stringify(updated));

    if (user?.uid !== "offline-user" && navigator.onLine) {
      try {
        await updateDoc(doc(db, "weddings", weddingId), { budgetTotal: total });
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Calculations for dashboard indicators
  const totalBudget = weddingDetails?.budgetTotal || 150000000;
  const spentAmount = budgetItems.reduce((acc, item) => {
    const itemPayments = item.payments?.reduce((pAcc, p) => pAcc + p.amount, 0) || 0;
    return acc + itemPayments;
  }, 0);

  // Installments checklist reminders
  const allInstallments = vendors.flatMap(v => v.installments.map(i => ({ ...i, vendorName: v.name })));
  const unpaidInstallments = allInstallments.filter(i => i.status !== "Lunas");

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans p-4">
        <Heart className="w-12 h-12 text-rose-500 fill-rose-500 animate-bounce mb-3" />
        <h3 className="text-base font-bold text-gray-800">Menyiapkan Perencana Pernikahan...</h3>
        <p className="text-xs text-gray-400 mt-1 text-center">Mengoneksikan sinkronisasi cloud real-time secara aman</p>
        
        {showOfflineBypass && (
          <button
            onClick={handleForceOffline}
            className="mt-6 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-2 animate-fadeIn"
          >
            🔌 Terlalu lama? Masuk Mode Offline
          </button>
        )}
      </div>
    );
  }

  // Not logged in view using Custom ID/PIN/Password Cloud System
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-100 p-8 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex p-3 rounded-full bg-rose-50 text-rose-500">
              <Heart className="w-8 h-8 fill-rose-500" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Wedding Planner</h1>
            <p className="text-xs text-gray-400">Kelola Rencana Pernikahan Lintas Perangkat Secara Real-time & Aman</p>
          </div>

          {/* Tab Selector */}
          <div className="flex border-b border-gray-100 pb-1">
            <button
              onClick={() => { setAuthTab("login"); setAuthError(""); }}
              className={`flex-1 pb-2.5 text-xs font-bold transition border-b-2 ${
                authTab === "login" 
                  ? "border-rose-500 text-rose-600 font-extrabold" 
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              Masuk Rencana
            </button>
            <button
              onClick={() => { setAuthTab("register"); setAuthError(""); }}
              className={`flex-1 pb-2.5 text-xs font-bold transition border-b-2 ${
                authTab === "register" 
                  ? "border-rose-500 text-rose-600 font-extrabold" 
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              Buat Rencana Baru
            </button>
          </div>

          {authError && (
            <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl text-center text-xs text-rose-600 font-medium">
              ⚠️ {authError}
            </div>
          )}

          {dbConfigError && (
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-800 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-amber-900">
                ⚠️ Koneksi Cloud Belum Siap
              </div>
              <p className="leading-relaxed">
                Database cloud Firestore belum diaktifkan atau tidak ditemukan pada proyek Firebase Anda. Aplikasi secara otomatis berjalan dalam <strong>Mode Offline (Lokal)</strong> agar Anda tetap dapat menggunakannya dengan lancar.
              </p>
              <div className="pt-1.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthError("");
                    setLoginPin("123456");
                    handleLoginWedding("123456");
                  }}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-[10px] transition"
                >
                  Gunakan Mode Demo Offline
                </button>
              </div>
            </div>
          )}

          {authTab === "login" ? (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleLoginWedding(loginPin);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1">PIN Akses (6 Digit)</label>
                  <input
                    type="password"
                    pattern="\d*"
                    maxLength={6}
                    required
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white text-gray-800 text-center tracking-widest focus:outline-none focus:border-rose-400"
                    placeholder="******"
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value)}
                  />
                  <span className="block text-[10px] text-gray-400 mt-1">Masukkan PIN Admin Utama atau PIN Hak Akses Kolaborasi Anda.</span>
                </div>
 
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      id="offlineModeCheckbox"
                      checked={useOfflineMode}
                      onChange={(e) => setUseOfflineMode(e.target.checked)}
                      className="rounded border-gray-300 text-rose-500 focus:ring-rose-400 w-3.5 h-3.5 accent-rose-500 cursor-pointer"
                    />
                    <span className="text-[11px] text-gray-500 font-medium">Bekerja Offline (Gunakan Cache Lokal)</span>
                  </label>
                </div>
 
                <button
                  type="submit"
                  className="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-2.5 px-4 rounded-xl transition text-xs shadow-md shadow-rose-200 mt-2"
                >
                  Masuk ke Dashboard Cloud
                </button>
              </form>
 
              {/* Demo Account Box */}
              <div className="border border-dashed border-rose-200 bg-rose-50/50 rounded-2xl p-4 space-y-2.5 text-center animate-fadeIn">
                <div>
                  <h4 className="text-xs font-bold text-rose-800">✨ Coba Akun Demo Pernikahan</h4>
                  <p className="text-[10px] text-gray-500">Gunakan PIN demo instan untuk melihat dashboard & fitur terisi.</p>
                </div>
                <div className="text-[10px] text-rose-950 font-mono flex justify-center gap-4">
                  <span>PIN Demo: <strong className="text-rose-600 font-bold">123456</strong></span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLoginPin("123456");
                    handleLoginWedding("123456");
                  }}
                  className="bg-white border border-rose-200 text-rose-600 hover:bg-rose-500 hover:text-white transition rounded-xl px-4 py-1.5 text-[11px] font-bold shadow-2xs w-full"
                >
                  🚀 Masuk Instan Akun Demo
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateWedding(
                  registerId,
                  registerPin,
                  registerOwnerName,
                  registerPartnerName,
                  registerWeddingDate,
                  registerBudget
                );
              }}
              className="space-y-4 max-h-[380px] overflow-y-auto pr-1"
            >
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1">ID Pernikahan Unik (Hanya huruf/angka)</label>
                <input
                  type="text"
                  required
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                  placeholder="Contoh: roniindah"
                  value={registerId}
                  onChange={(e) => setRegisterId(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1">PIN (6 Digit)</label>
                <input
                  type="password"
                  pattern="\d*"
                  maxLength={6}
                  required
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white text-gray-800 text-center tracking-widest focus:outline-none focus:border-rose-400"
                  placeholder="******"
                  value={registerPin}
                  onChange={(e) => setRegisterPin(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-gray-50 pt-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1">Nama Mempelai Pria</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    placeholder="Andi"
                    value={registerOwnerName}
                    onChange={(e) => setRegisterOwnerName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1">Nama Mempelai Wanita</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    placeholder="Tias"
                    value={registerPartnerName}
                    onChange={(e) => setRegisterPartnerName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1">Tanggal Pernikahan</label>
                  <input
                    type="date"
                    required
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={registerWeddingDate}
                    onChange={(e) => setRegisterWeddingDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-gray-400 mb-1">Target Total Anggaran (Rp)</label>
                  <input
                    type="number"
                    required
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={registerBudget}
                    onChange={(e) => setRegisterBudget(Number(e.target.value))}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-2.5 px-4 rounded-xl transition text-xs shadow-md shadow-rose-200 mt-2"
              >
                Buat Rencana Pernikahan Cloud
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Logged in Main shell view
  return (
    <div className="h-screen max-h-screen overflow-hidden bg-slate-50 flex flex-col font-sans">
      <style dangerouslySetInnerHTML={{ __html: injectThemeStyles() }} />

      {/* Mode Simulasi Alert Banner */}
      {activeRole && (
        <div className="bg-amber-600 text-white py-2 px-4 text-center text-xs font-semibold flex items-center justify-center gap-4 shrink-0 shadow-md">
          <span className="flex items-center gap-1.5">
            <Eye className="w-4 h-4 animate-pulse" />
            <span>⚠️ <strong>Mode Simulasi:</strong> Anda sedang melihat dashboard sebagai role <strong>{activeRole.name}</strong> (Hak akses terbatas).</span>
          </span>
          <button
            onClick={() => setActiveRole(null)}
            className="bg-white text-amber-700 hover:bg-amber-50 px-3 py-1 rounded-lg text-[10px] font-extrabold uppercase transition tracking-wider shadow-xs shrink-0"
          >
            Keluar Simulasi
          </button>
        </div>
      )}
      
      {/* Real-time sync alerts banner if payment is due */}
      {unpaidInstallments.length > 0 && (
        <div className="bg-amber-500 text-white py-2 px-4 text-center text-xs font-semibold flex items-center justify-center gap-2 animate-pulse shrink-0">
          <Smartphone className="w-4 h-4" />
          <span>Pengingat: Anda memiliki {unpaidInstallments.length} cicilan vendor yang belum terbayar! Periksa jatuh tempo sekarang.</span>
        </div>
      )}

      {/* Main navigation header */}
      <header className="bg-white border-b border-gray-100 py-4 px-6 flex items-center justify-between shrink-0 flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsDashboardCollapsed(!isDashboardCollapsed)}
            className="p-1.5 rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-100 border border-rose-100 transition flex items-center gap-1 shadow-2xs mr-1"
            title={isDashboardCollapsed ? "Tampilkan Menu Kiri" : "Sembunyikan Menu Kiri"}
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="p-2 bg-rose-500 text-white rounded-xl hidden sm:block">
            <Heart className="w-5 h-5 fill-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <span className="sm:hidden text-rose-500 font-extrabold font-serif">❦</span>
              Wedding Planner
            </h1>
            <p className="text-[10px] text-gray-500 flex items-center gap-1 font-mono">
              {user?.uid === "offline-user" ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-500 inline-block animate-pulse"></span>
                  <span className="text-amber-600 font-bold">Mode Offline Lokal</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Cloud Sync: {weddingId.substring(0, 12)}...
                </>
              )}
            </p>
          </div>
        </div>

        {/* User profile with logout & customizable calendar */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 relative">
            {googleAccessToken ? (
              <span className="bg-emerald-50 text-emerald-700 text-[10px] px-2.5 py-1 rounded-full border border-emerald-100 flex items-center gap-1 font-mono">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Cal: {calendarEmail.length > 18 ? `${calendarEmail.substring(0, 15)}...` : calendarEmail} ({calendarOwnerName})
              </span>
            ) : (
              <button
                onClick={handleGoogleLogin}
                className="bg-white border border-gray-300 hover:border-rose-300 text-gray-700 hover:text-rose-500 text-[10px] font-bold px-2.5 py-1.5 rounded-full transition flex items-center gap-1"
              >
                <CalendarIcon className="w-3 h-3" /> Hubungkan Kalender ({calendarOwnerName})
              </button>
            )}

            {/* Customize connection settings */}
            <button
              onClick={() => setIsEditingCalendarSettings(!isEditingCalendarSettings)}
              className="p-1 rounded hover:bg-slate-100 text-gray-400 hover:text-gray-600 transition"
              title="Kustomisasi Koneksi Kalender"
            >
              <Pencil className="w-3 h-3" />
            </button>

            {isEditingCalendarSettings && (
              <div className="absolute right-0 top-10 bg-white border border-gray-100 rounded-xl p-4 shadow-xl z-50 w-64 space-y-3 animate-scaleUp">
                <h4 className="text-xs font-bold text-gray-800">Kustomisasi Koneksi Kalender</h4>
                <div className="space-y-2">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-500 mb-0.5">Nama Pemilik Kalender</label>
                    <input
                      type="text"
                      className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                      value={calendarOwnerName}
                      onChange={e => setCalendarOwnerName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-500 mb-0.5">Email Sinkronisasi</label>
                    <input
                      type="email"
                      className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                      value={calendarEmail}
                      onChange={e => setCalendarEmail(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-1.5 pt-1">
                  <button
                    onClick={() => setIsEditingCalendarSettings(false)}
                    className="text-[10px] text-gray-500 hover:underline px-2 py-1"
                  >
                    Batal
                  </button>
                  <button
                    onClick={() => handleSaveCalendarSettings(calendarEmail, calendarOwnerName)}
                    className="bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold px-2.5 py-1 rounded transition"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-gray-800">{user.displayName || "Mempelai"}</p>
            <p className="text-[10px] text-gray-400 overflow-hidden text-ellipsis max-w-[120px]">{user.email || "Mode Tamu"}</p>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition"
            title="Keluar Akun"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main layout */}
      <div className="flex-1 flex overflow-hidden relative">

        {/* Backdrop for mobile sidebar drawer */}
        {!isDashboardCollapsed && (
          <div 
            className="md:hidden fixed inset-0 bg-gray-900/40 z-40 transition-opacity"
            onClick={() => setIsDashboardCollapsed(true)}
          />
        )}

        {/* Sidebar Left Dashboard */}
        <aside
          className={`bg-white border-r border-gray-100 flex flex-col shrink-0 transition-all duration-300 z-50 md:z-30 absolute md:relative top-0 bottom-0 left-0 h-full ${
            isDashboardCollapsed 
              ? "-translate-x-full md:translate-x-0 md:w-0 md:hidden" 
              : "translate-x-0 w-60 p-3.5 space-y-3.5 overflow-y-auto shadow-xl md:shadow-none"
          }`}
        >
          {/* Mobile Sidebar Close Button Header */}
          <div className="flex items-center justify-between md:hidden pb-1 border-b border-gray-100">
            <div className="flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span className="font-extrabold text-gray-800 text-[11px]">Menu Navigasi</span>
            </div>
            <button 
              onClick={() => setIsDashboardCollapsed(true)}
              className="p-1 rounded-lg hover:bg-slate-100 text-gray-400 hover:text-gray-600 transition"
              title="Sembunyikan Menu"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* 1. Mempelai & Rencana Tanggal */}
          <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-100/80">
            <h2 className="text-[9px] font-mono uppercase tracking-wider text-gray-400 font-bold">Mempelai & Tanggal</h2>
            <div className="mt-0.5">
              <span className="text-xs font-bold text-gray-800 block truncate">
                {weddingDetails?.ownerName || "Bride"} & {weddingDetails?.partnerName || "Groom"}
              </span>
            </div>
            
            {isEditingDate ? (
              <div className="flex items-center gap-1 mt-1">
                <input 
                  type="date"
                  className="border border-gray-300 rounded px-1.5 py-0.5 text-[10px] bg-white text-gray-800 focus:outline-none focus:border-rose-400 w-full"
                  value={weddingDetails?.weddingDate || "2027-07-05"}
                  onChange={(e) => {
                    handleUpdateWeddingDate(e.target.value);
                    setIsEditingDate(false);
                  }}
                  onBlur={() => setIsEditingDate(false)}
                  autoFocus
                />
              </div>
            ) : (
              <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center justify-between group">
                <span className="truncate">💍 {formatWeddingDateAndCountdown(weddingDetails?.weddingDate)}</span>
                <button 
                  onClick={() => setIsEditingDate(true)}
                  className="p-0.5 rounded hover:bg-rose-50 text-rose-400 hover:text-rose-600 transition shrink-0"
                  title="Ubah Tanggal Pernikahan"
                >
                  <Pencil className="w-2.5 h-2.5" />
                </button>
              </p>
            )}
          </div>

          {/* 2. Progress Penyerapan Anggaran */}
          <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-100/80">
            <h2 className="text-[9px] font-mono uppercase tracking-wider text-gray-400 font-bold">Progress Anggaran</h2>
            <div className="mt-0.5 flex justify-between items-baseline">
              <span className="text-[10px] font-bold text-gray-800">
                {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(spentAmount)}
              </span>
              <span className="text-[8px] text-gray-400">Lim: {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(totalBudget)}</span>
            </div>
            <div className="w-full bg-gray-200/60 h-1 rounded-full mt-1.5 overflow-hidden">
              <div 
                style={{ width: `${Math.min(100, (spentAmount / (totalBudget || 1)) * 100)}%` }}
                className={`h-full rounded-full ${spentAmount > totalBudget ? "bg-rose-600" : "bg-rose-500"}`}
              />
            </div>
            <p className="text-[8px] text-gray-400 mt-1">Terpakai {Math.round((spentAmount / (totalBudget || 1)) * 100)}% dari limit.</p>
          </div>

          {/* 3. Tips Perencanaan Minggu Ini */}
          <div className="bg-rose-50/30 p-2.5 rounded-xl border border-rose-100/50 flex items-start gap-2">
            <Sparkles className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-[9px] font-bold text-rose-800">Tips Perencanaan</p>
              <p className="text-[9px] text-gray-500 mt-0.5 leading-tight">"Lengkapi berkas N1 KUA dan selesaikan review komparasi vendor katering sebelum akhir bulan."</p>
            </div>
          </div>

          {/* 4. MENU PERENCANAAN List */}
          <div className="space-y-1">
            <h2 className="text-[9px] font-mono uppercase tracking-wider text-gray-400 font-bold mb-1 px-1">MENU PERENCANAAN</h2>
            <div className="flex flex-col gap-0.5">
              {TABS.filter(tab => getTabPermission(tab.id) !== "none").map(tab => {
                const Icon = tab.icon;
                const isUnreadNotif = tab.id === "notifications" && notifications.filter(n => !n.read).length > 0;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      if (window.innerWidth < 768) {
                        setIsDashboardCollapsed(true);
                      }
                    }}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition w-full ${
                      isActive 
                        ? "bg-rose-500 text-white shadow-sm" 
                        : "text-gray-600 hover:bg-rose-50/40 hover:text-rose-600"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </div>
                    {isUnreadNotif && (
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? "bg-white" : "bg-rose-500 animate-pulse"}`} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Setup Warna Tema Website */}
          <div className="pt-3 border-t border-gray-100">
            <button
              onClick={() => {
                setIsThemeSetupOpen(!isThemeSetupOpen);
              }}
              className="w-full flex items-center justify-between bg-slate-50 hover:bg-rose-50/40 text-gray-600 hover:text-rose-600 border border-slate-100 hover:border-rose-100 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3 text-rose-500 animate-pulse" />
                <span>Setup Warna Tema</span>
              </span>
              {isThemeSetupOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {isThemeSetupOpen && (
              <div className="mt-1.5 bg-slate-50/60 border border-slate-100 p-2 rounded-lg animate-fadeIn space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[8px] text-gray-400">Pilih palet:</span>
                  <button
                    onClick={() => {
                      const randomIdx = Math.floor(Math.random() * PALETTES.length);
                      setActivePalette(PALETTES[randomIdx]);
                      localStorage.setItem("wedding_theme_palette", JSON.stringify(PALETTES[randomIdx]));
                    }}
                    className="text-[8px] font-bold text-rose-500 hover:underline"
                  >
                    🎲 Acak
                  </button>
                </div>

                <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                  {PALETTES.map(p => {
                    const isSelected = activePalette.name === p.name;
                    return (
                      <button
                        key={p.name}
                        onClick={() => {
                          setActivePalette(p);
                          localStorage.setItem("wedding_theme_palette", JSON.stringify(p));
                        }}
                        className={`w-full p-1.5 rounded-md bg-white border text-left flex flex-col gap-0.5 transition ${
                          isSelected ? "border-rose-400 ring-1 ring-rose-50" : "border-gray-100 hover:border-rose-50"
                        }`}
                      >
                        <span className="text-[8px] font-bold text-gray-700 block truncate">{p.name}</span>
                        <div className="flex h-1.5 w-full rounded overflow-hidden">
                          {[p.colors[1], p.colors[3], p.colors[5], p.colors[7], p.colors[9]].map((color, cidx) => (
                            <div key={cidx} style={{ backgroundColor: color }} className="flex-1" />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Mobile bottom navigation fallback */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-40 flex justify-around py-2 shrink-0 shadow-lg">
          {TABS.filter(tab => getTabPermission(tab.id) !== "none").map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center text-[9px] font-medium transition flex-1 py-1 ${
                  activeTab === tab.id ? "text-rose-500 font-semibold" : "text-gray-400"
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="truncate max-w-[50px]">{tab.label.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Main interactive viewport */}
        <main className="flex-1 overflow-y-auto p-6 pb-24 md:pb-6">
          {activeTab === "dashboard" && (
            <BudgetDashboard
              budgetItems={budgetItems}
              totalBudget={totalBudget}
              onUpdateBudgetItems={handleUpdateBudgetItems}
              onUpdateTotalBudget={handleUpdateTotalBudget}
              weddingDate={weddingDetails?.weddingDate}
              weddingDetails={weddingDetails}
              permission={getTabPermission("dashboard")}
              transactions={transactions}
              onUpdateTransactions={handleUpdateTransactions}
            />
          )}

          {activeTab === "vendors" && (
            <div className={getTabPermission("vendors") === "view" ? "pointer-events-none opacity-90 select-none relative" : ""}>
              {getTabPermission("vendors") === "view" && (
                <div className="absolute inset-0 bg-gray-500/5 z-40 pointer-events-auto cursor-not-allowed" title="Mode Baca Saja" />
              )}
              {getTabPermission("vendors") === "view" && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-2xl flex items-center gap-2 mb-4 pointer-events-auto">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">Akses Terbatas: Mode Baca Saja</p>
                    <p className="text-[10px] opacity-90">Anda memiliki izin untuk melihat, namun tidak dapat mengedit atau mengubah data vendor.</p>
                  </div>
                </div>
              )}
              <VendorComparison
                vendors={vendors}
                onUpdateVendors={handleUpdateVendors}
                onSyncToGoogleCalendar={syncToGoogleCalendar}
                isCalendarAuthenticated={!!googleAccessToken}
                onAuthenticateCalendar={handleGoogleLogin}
              />
            </div>
          )}

          {activeTab === "selected_vendors" && (
            <div className={getTabPermission("vendors") === "view" ? "pointer-events-none opacity-90 select-none relative" : ""}>
              {getTabPermission("vendors") === "view" && (
                <div className="absolute inset-0 bg-gray-500/5 z-40 pointer-events-auto cursor-not-allowed" title="Mode Baca Saja" />
              )}
              {getTabPermission("vendors") === "view" && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-2xl flex items-center gap-2 mb-4 pointer-events-auto">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">Akses Terbatas: Mode Baca Saja</p>
                    <p className="text-[10px] opacity-90">Anda memiliki izin untuk melihat, namun tidak dapat mengedit atau mengubah data vendor terpilih.</p>
                  </div>
                </div>
              )}
              <SelectedVendors
                vendors={vendors}
                onUpdateVendors={handleUpdateVendors}
                weddingDetails={weddingDetails}
              />
            </div>
          )}

          {activeTab === "lamaran" && (
            <LamaranPreparation
              lamaranData={lamaranData}
              onUpdateLamaranData={handleUpdateLamaranData}
              permission={getTabPermission("lamaran")}
              weddingNames={{
                ownerName: weddingDetails?.ownerName || "Mempelai Pria",
                partnerName: weddingDetails?.partnerName || "Mempelai Wanita"
              }}
            />
          )}

          {activeTab === "guests" && (
            <GuestList
              guests={guests}
              onUpdateGuests={handleUpdateGuests}
              permission={getTabPermission("guests")}
            />
          )}

          {activeTab === "kua" && (
            <KUADocuments
              documents={kuaDocs}
              onUpdateDocuments={handleUpdateDocuments}
              permission={getTabPermission("kua")}
            />
          )}

          {activeTab === "collaboration" && (
            <Collaboration
              weddingId={weddingId}
              partnerEmail={weddingDetails?.partnerEmail || ""}
              ownerEmail={weddingDetails?.ownerEmail || ""}
              userEmail={user.email || `anon-${user.uid}`}
              onUpdatePartnerEmail={handleUpdatePartnerEmail}
              onJoinWeddingId={handleJoinWeddingId}
              onCreateNewWedding={handleCreateNewWedding}
              roles={weddingDetails?.roles || []}
              onUpdateRoles={handleUpdateRoles}
              userRole={activeRole ? activeRole.name : "Mempelai Utama (Admin)"}
              permission={getTabPermission("collaboration")}
              onPreviewRole={setActiveRole}
            />
          )}

          {activeTab === "notifications" && (
            <NotificationCenter
              notifications={notifications}
              onMarkAsRead={handleMarkNotifRead}
              onClearAll={handleClearAllNotif}
            />
          )}
        </main>
      </div>
    </div>
  );
}
