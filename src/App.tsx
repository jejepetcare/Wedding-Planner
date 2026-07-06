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
  Pencil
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
  collection, 
  onSnapshot,
  getDocs
} from "firebase/firestore";
import { 
  BudgetItem, 
  Guest, 
  Vendor, 
  KUADocument, 
  Wedding, 
  NotificationItem 
} from "./types";

import BudgetDashboard from "./components/BudgetDashboard";
import GuestList from "./components/GuestList";
import VendorComparison from "./components/VendorComparison";
import SelectedVendors from "./components/SelectedVendors";
import KUADocuments from "./components/KUADocuments";
import Collaboration from "./components/Collaboration";
import NotificationCenter from "./components/NotificationCenter";

const TABS = [
  { id: "dashboard", label: "Dashboard Anggaran", icon: DollarSign },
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

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  
  // Auth states
  const [user, setUser] = useState<any>(null);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [isSyncingWithGoogle, setIsSyncingWithGoogle] = useState(false);

  // Wedding instance states
  const [weddingId, setWeddingId] = useState<string>("");
  const [weddingDetails, setWeddingDetails] = useState<Wedding | null>(null);

  // Operational states
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [kuaDocs, setKuaDocs] = useState<KUADocument[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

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

    if (user?.isDemo) {
      saveCurrentLocalState({ weddingDetails: updated });
    } else {
      try {
        const { updateDoc, doc } = await import("firebase/firestore");
        await updateDoc(doc(db, "weddings", weddingId), { weddingDate: newDate });
      } catch (err) {
        console.error("Gagal mengupdate tanggal pernikahan:", err);
      }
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
  };

  // Monitor Auth Changes
  useEffect(() => {
    const demoUserStr = localStorage.getItem("demo_user_session");
    if (demoUserStr) {
      try {
        const demoUser = JSON.parse(demoUserStr);
        setUser(demoUser);
        loadOrInitializeWedding(demoUser.email || `anon-${demoUser.uid}`, demoUser);
        return;
      } catch (e) {
        localStorage.removeItem("demo_user_session");
      }
    }

    const unsubscribe = initAuth(
      async (firebaseUser, token) => {
        setUser(firebaseUser);
        if (token) {
          setGoogleAccessToken(token);
        }
        await loadOrInitializeWedding(firebaseUser.email || `anon-${firebaseUser.uid}`, firebaseUser);
      },
      () => {
        if (!localStorage.getItem("demo_user_session")) {
          setUser(null);
          setLoading(false);
        }
      }
    );
    return () => unsubscribe();
  }, []);

  // Set up real-time listener for current wedding ID changes
  useEffect(() => {
    if (!weddingId || user?.isDemo) return;

    // 1. Listen to budget items
    const unsubBudget = onSnapshot(collection(db, "weddings", weddingId, "anggaran"), (snapshot) => {
      const items: BudgetItem[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as BudgetItem);
      });
      setBudgetItems(items);
    });

    // 2. Listen to guest lists
    const unsubGuests = onSnapshot(collection(db, "weddings", weddingId, "tamu"), (snapshot) => {
      const items: Guest[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Guest);
      });
      setGuests(items);
    });

    // 3. Listen to vendors
    const unsubVendors = onSnapshot(collection(db, "weddings", weddingId, "vendors"), (snapshot) => {
      const items: Vendor[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Vendor);
      });
      setVendors(items);
    });

    // 4. Listen to KUA Documents
    const unsubKua = onSnapshot(collection(db, "weddings", weddingId, "dokumenKUA"), (snapshot) => {
      const items: KUADocument[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as KUADocument);
      });
      setKuaDocs(items);
    });

    // 5. Listen to notifications
    const unsubNotif = onSnapshot(collection(db, "weddings", weddingId, "notifikasi"), (snapshot) => {
      const items: NotificationItem[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as NotificationItem);
      });
      // Sort newest notifications first
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(items);
    });

    // 6. Listen to Wedding details
    const unsubWedding = onSnapshot(doc(db, "weddings", weddingId), (docSnapshot) => {
      if (docSnapshot.exists()) {
        setWeddingDetails({ id: docSnapshot.id, ...docSnapshot.data() } as Wedding);
      }
    });

    return () => {
      unsubBudget();
      unsubGuests();
      unsubVendors();
      unsubKua();
      unsubNotif();
      unsubWedding();
    };
  }, [weddingId, user]);

  interface LocalWeddingData {
    weddingDetails: Wedding;
    budgetItems: BudgetItem[];
    guests: Guest[];
    vendors: Vendor[];
    kuaDocs: KUADocument[];
    notifications: NotificationItem[];
  }

  const loadLocalDemoData = (activeId: string) => {
    const dataStr = localStorage.getItem(`local_wedding_data_${activeId}`);
    if (dataStr) {
      try {
        const data: LocalWeddingData = JSON.parse(dataStr);
        setWeddingDetails(data.weddingDetails);
        setBudgetItems(data.budgetItems || []);
        setGuests(data.guests || []);
        setVendors(data.vendors || []);
        setKuaDocs(data.kuaDocs || []);
        setNotifications(data.notifications || []);
        return;
      } catch (e) {
        console.error("Gagal memuat data lokal:", e);
      }
    }

    // Generate default seed data locally
    const defaultDetails: Wedding = {
      id: activeId,
      ownerEmail: "mempelai.tamu@demo.com",
      partnerEmail: "",
      weddingDate: "2027-07-05",
      ownerName: "Calon Pengantin Pria",
      partnerName: "Calon Pengantin Wanita",
      budgetTotal: 150000000,
      createdAt: new Date().toISOString()
    };

    const defaultBudget: BudgetItem[] = [
      { id: "b1", category: "Catering", itemName: "Buffet Utama 500 Pax", allocated: 50000000, actual: 0, status: "Draft", notes: "Estimasi catering tamu" },
      { id: "b2", category: "Dekorasi", itemName: "Pelaminan & Lorong Masuk Rustic", allocated: 25000000, actual: 0, status: "Draft", notes: "Termasuk hand bouquet" },
      { id: "b3", category: "MUA", itemName: "Rias Pengantin Akad & Resepsi", allocated: 15000000, actual: 0, status: "Draft" },
      { id: "b4", category: "Busana", itemName: "Sewa Kebaya & Basofi Pengantin", allocated: 10000000, actual: 0, status: "Draft" },
      { id: "b5", category: "Entertainment", itemName: "Acoustic Band & Sound System", allocated: 8000000, actual: 0, status: "Draft" },
      { id: "b6", category: "Souvenir", itemName: "Souvenir Gelas Custom 300 Pcs", allocated: 6000000, actual: 0, status: "Draft" }
    ];

    const defaultGuests: Guest[] = [
      { id: "g1", name: "Keluarga Om Sastro", rsvp: "Hadir", category: "Keluarga", contact: "08129999222", invitedCount: 4, checkedIn: false },
      { id: "g2", name: "Bapak Lurah Setempat", rsvp: "Pending", category: "VVIP", contact: "08138888777", invitedCount: 2, checkedIn: false },
      { id: "g3", name: "Siti Rahma (Teman SMA)", rsvp: "Tidak Hadir", category: "Teman Sekolah", contact: "siti@gmail.com", invitedCount: 1, checkedIn: false },
      { id: "g4", name: "Roni Hermansyah", rsvp: "Hadir", category: "Teman Kantor", contact: "0815444555", invitedCount: 2, checkedIn: true }
    ];

    const defaultVendors: Vendor[] = [
      {
        id: "v1",
        category: "Catering",
        name: "Catering Delicia Nusantara",
        specialization: "Spesialis Prasmanan Tradisional Nusantara",
        contact: "08112223334",
        status: "Nego",
        price: 48000000,
        rating: 5,
        benefits: "- Bonus Pondokan Bakso 100 Pax\n- Food Tasting 6 Orang\n- Waiter Profesional",
        notes: "Makanannya terkenal lezat dan pelayanan bintang lima. Lokasi dekat dengan rumah.",
        installments: [
          { id: "i1_1", amount: 10000000, dueDate: "2026-08-01", status: "Belum Bayar", description: "DP Booking Tanggal" },
          { id: "i1_2", amount: 20000000, dueDate: "2026-12-15", status: "Belum Bayar", description: "Termin Kedua" },
          { id: "i1_3", amount: 18000000, dueDate: "2027-06-01", status: "Belum Bayar", description: "Pelunasan (H-1 Bulan)" }
        ],
        payments: []
      },
      {
        id: "v2",
        category: "Catering",
        name: "Catering Agung Rasa",
        specialization: "Spesialis Hidangan Internasional & Western",
        contact: "08135555666",
        status: "Riset",
        price: 52000000,
        rating: 4,
        benefits: "- Bonus Pondokan Es Puter\n- Dekorasi Meja Prasmanan Premium",
        notes: "Lebih mahal, tapi porsi pondokan yang ditawarkan sedikit lebih banyak.",
        installments: [],
        payments: []
      }
    ];

    const defaultKua: KUADocument[] = [
      { id: "k1", name: "Surat Pengantar RT/RW (Model N1)", requiredFor: "Bersama", status: "Selesai", isEncrypted: false, notes: "Sudah diurus ke ketua RT setempat.", updatedAt: "2026-07-05" },
      { id: "k2", name: "Surat Persetujuan Mempelai (Model N4)", requiredFor: "Bersama", status: "Dalam Proses", isEncrypted: false, notes: "Sedang menunggu tanda tangan calon pasangan.", updatedAt: "2026-07-05" },
      { id: "k3", name: "Pasfoto Ukuran 2x3 & 4x6 Latar Biru", requiredFor: "Bersama", status: "Belum Ada", isEncrypted: false, notes: "Rencana foto bersama akhir pekan ini.", updatedAt: "2026-07-05" }
    ];

    const defaultNotif: NotificationItem[] = [
      { id: "n1", title: "Selamat Datang!", message: "Rencana pernikahan 1 tahun Anda telah berhasil diinisialisasi. Mari kelola keuangan & daftar tamu secara terstruktur.", type: "system", createdAt: new Date().toLocaleTimeString(), read: false },
      { id: "n2", title: "Pengingat Cicilan", message: "Jadwal cicilan pertama senilai Rp 10.000.000 untuk Catering Delicia Nusantara jatuh tempo pada 2026-08-01.", type: "payment", createdAt: new Date().toLocaleTimeString(), read: false }
    ];

    setWeddingDetails(defaultDetails);
    setBudgetItems(defaultBudget);
    setGuests(defaultGuests);
    setVendors(defaultVendors);
    setKuaDocs(defaultKua);
    setNotifications(defaultNotif);

    const initialData: LocalWeddingData = {
      weddingDetails: defaultDetails,
      budgetItems: defaultBudget,
      guests: defaultGuests,
      vendors: defaultVendors,
      kuaDocs: defaultKua,
      notifications: defaultNotif
    };
    localStorage.setItem(`local_wedding_data_${activeId}`, JSON.stringify(initialData));
  };

  const saveCurrentLocalState = (overrides: Partial<LocalWeddingData> = {}) => {
    if (!weddingId) return;
    const currentDataStr = localStorage.getItem(`local_wedding_data_${weddingId}`);
    let currentData: LocalWeddingData;
    if (currentDataStr) {
      try {
        currentData = JSON.parse(currentDataStr);
      } catch (e) {
        currentData = {
          weddingDetails: weddingDetails!,
          budgetItems,
          guests,
          vendors,
          kuaDocs,
          notifications
        };
      }
    } else {
      currentData = {
        weddingDetails: weddingDetails!,
        budgetItems,
        guests,
        vendors,
        kuaDocs,
        notifications
      };
    }

    const mergedData = {
      ...currentData,
      ...overrides
    };

    localStorage.setItem(`local_wedding_data_${weddingId}`, JSON.stringify(mergedData));
  };

  // Load wedding or create initial seed data
  const loadOrInitializeWedding = async (userEmail: string, currentUser?: any) => {
    try {
      setLoading(true);

      const activeUser = currentUser || user;
      const isUserDemo = activeUser?.isDemo;

      if (isUserDemo) {
        let activeId = localStorage.getItem(`wedding_id_${userEmail}`);
        if (!activeId) {
          activeId = `wedding-demo-${crypto.randomUUID().substring(0, 8)}`;
        }
        setWeddingId(activeId);
        localStorage.setItem(`wedding_id_${userEmail}`, activeId);
        loadLocalDemoData(activeId);
        setLoading(false);
        return;
      }

      // Check if user has a wedding ID saved locally
      let activeId = localStorage.getItem(`wedding_id_${userEmail}`);
      
      if (!activeId) {
        // Search Firestore weddings where ownerEmail === userEmail or partnerEmail === userEmail
        const qRef = collection(db, "weddings");
        const allWeds = await getDocs(qRef);
        let foundId = "";
        allWeds.forEach((doc) => {
          const data = doc.data();
          if (data.ownerEmail === userEmail || data.partnerEmail === userEmail) {
            foundId = doc.id;
          }
        });

        if (foundId) {
          activeId = foundId;
        } else {
          // Generate new wedding ID and seed initial database
          activeId = `wedding-${crypto.randomUUID().substring(0, 8)}`;
          await createSeedWedding(activeId, userEmail);
        }
      }

      setWeddingId(activeId);
      localStorage.setItem(`wedding_id_${userEmail}`, activeId);
      setLoading(false);
    } catch (err) {
      console.error("Gagal menginisialisasi database:", err);
      setLoading(false);
    }
  };

  const createSeedWedding = async (id: string, email: string) => {
    // 1. Create main Wedding doc
    const newWedding: Wedding = {
      id,
      ownerEmail: email,
      partnerEmail: "",
      weddingDate: "2027-07-05", // 1 year from now
      ownerName: "Calon Pengantin Pria",
      partnerName: "Calon Pengantin Wanita",
      budgetTotal: 150000000, // Rp 150.000.000
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(db, "weddings", id), newWedding);

    // 2. Seed budget items
    const seedBudget: BudgetItem[] = [
      { id: "b1", category: "Catering", itemName: "Buffet Utama 500 Pax", allocated: 50000000, actual: 0, status: "Draft", notes: "Estimasi catering tamu" },
      { id: "b2", category: "Dekorasi", itemName: "Pelaminan & Lorong Masuk Rustic", allocated: 25000000, actual: 0, status: "Draft", notes: "Termasuk hand bouquet" },
      { id: "b3", category: "MUA", itemName: "Rias Pengantin Akad & Resepsi", allocated: 15000000, actual: 0, status: "Draft" },
      { id: "b4", category: "Busana", itemName: "Sewa Kebaya & Basofi Pengantin", allocated: 10000000, actual: 0, status: "Draft" },
      { id: "b5", category: "Entertainment", itemName: "Acoustic Band & Sound System", allocated: 8000000, actual: 0, status: "Draft" },
      { id: "b6", category: "Souvenir", itemName: "Souvenir Gelas Custom 300 Pcs", allocated: 6000000, actual: 0, status: "Draft" }
    ];
    for (const item of seedBudget) {
      await setDoc(doc(db, "weddings", id, "anggaran", item.id), item);
    }

    // 3. Seed guests
    const seedGuests: Guest[] = [
      { id: "g1", name: "Keluarga Om Sastro", rsvp: "Hadir", category: "Keluarga", contact: "08129999222", invitedCount: 4, checkedIn: false },
      { id: "g2", name: "Bapak Lurah Setempat", rsvp: "Pending", category: "VVIP", contact: "08138888777", invitedCount: 2, checkedIn: false },
      { id: "g3", name: "Siti Rahma (Teman SMA)", rsvp: "Tidak Hadir", category: "Teman Sekolah", contact: "siti@gmail.com", invitedCount: 1, checkedIn: false },
      { id: "g4", name: "Roni Hermansyah", rsvp: "Hadir", category: "Teman Kantor", contact: "0815444555", invitedCount: 2, checkedIn: true }
    ];
    for (const item of seedGuests) {
      await setDoc(doc(db, "weddings", id, "tamu", item.id), item);
    }

    // 4. Seed vendors
    const seedVendors: Vendor[] = [
      {
        id: "v1",
        category: "Catering",
        name: "Catering Delicia Nusantara",
        contact: "08112223334",
        status: "Nego",
        price: 48000000,
        rating: 5,
        benefits: "- Bonus Pondokan Bakso 100 Pax\n- Food Tasting 6 Orang\n- Waiter Profesional",
        notes: "Makanannya terkenal lezat dan pelayanan bintang lima. Lokasi dekat dengan rumah.",
        installments: [
          { id: "i1_1", amount: 10000000, dueDate: "2026-08-01", status: "Belum Bayar", description: "DP Booking Tanggal" },
          { id: "i1_2", amount: 20000000, dueDate: "2026-12-15", status: "Belum Bayar", description: "Termin Kedua" },
          { id: "i1_3", amount: 18000000, dueDate: "2027-06-01", status: "Belum Bayar", description: "Pelunasan (H-1 Bulan)" }
        ],
        payments: []
      },
      {
        id: "v2",
        category: "Catering",
        name: "Catering Agung Rasa",
        contact: "08135555666",
        status: "Riset",
        price: 52000000,
        rating: 4,
        benefits: "- Bonus Pondokan Es Puter\n- Dekorasi Meja Prasmanan Premium",
        notes: "Lebih mahal, tapi porsi pondokan yang ditawarkan sedikit lebih banyak.",
        installments: [],
        payments: []
      }
    ];
    for (const item of seedVendors) {
      await setDoc(doc(db, "weddings", id, "vendors", item.id), item);
    }

    // 5. Seed KUA checklist
    const seedKUA: KUADocument[] = [
      { id: "k1", name: "Surat Pengantar RT/RW (Model N1)", requiredFor: "Bersama", status: "Selesai", isEncrypted: false, notes: "Sudah diurus ke ketua RT setempat.", updatedAt: "2026-07-05" },
      { id: "k2", name: "Surat Persetujuan Mempelai (Model N4)", requiredFor: "Bersama", status: "Dalam Proses", isEncrypted: false, notes: "Sedang menunggu tanda tangan calon pasangan.", updatedAt: "2026-07-05" },
      { id: "k3", name: "Pasfoto Ukuran 2x3 & 4x6 Latar Biru", requiredFor: "Bersama", status: "Belum Ada", isEncrypted: false, notes: "Rencana foto bersama akhir pekan ini.", updatedAt: "2026-07-05" }
    ];
    for (const item of seedKUA) {
      await setDoc(doc(db, "weddings", id, "dokumenKUA", item.id), item);
    }

    // 6. Seed notifications
    const seedNotif: NotificationItem[] = [
      { id: "n1", title: "Selamat Datang!", message: "Rencana pernikahan 1 tahun Anda telah berhasil diinisialisasi. Mari kelola keuangan & daftar tamu secara terstruktur.", type: "system", createdAt: new Date().toLocaleTimeString(), read: false },
      { id: "n2", title: "Pengingat Cicilan", message: "Jadwal cicilan pertama senilai Rp 10.000.000 untuk Catering Delicia Nusantara jatuh tempo pada 2026-08-01.", type: "payment", createdAt: new Date().toLocaleTimeString(), read: false }
    ];
    for (const item of seedNotif) {
      await setDoc(doc(db, "weddings", id, "notifikasi", item.id), item);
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

  const handleGoogleLogin = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        if (result.accessToken) {
          setGoogleAccessToken(result.accessToken);
        }
      }
    } catch (err) {
      alert("Gagal masuk dengan Google.");
    }
  };

  const handleDemoLogin = async () => {
    try {
      // Try to sign in anonymously with Firebase first
      const result = await anonymousSignIn();
      setUser(result);
    } catch (err: any) {
      console.warn("Firebase anonymous sign-in is disabled/restricted, falling back to secure offline local guest mode:", err);
      // Fallback: Create a mock user object and save it in localStorage
      const demoUser = {
        uid: "demo-guest-user",
        email: "mempelai.tamu@demo.com",
        displayName: "Mempelai Tamu (Offline)",
        isDemo: true
      };
      localStorage.setItem("demo_user_session", JSON.stringify(demoUser));
      setUser(demoUser);
      await loadOrInitializeWedding("mempelai.tamu@demo.com", demoUser);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem("demo_user_session");
    // Clear cache keys
    const keys = Object.keys(localStorage);
    keys.forEach(k => {
      if (k.startsWith("wedding_id_mempelai.tamu") || k.startsWith("local_wedding_data_")) {
        localStorage.removeItem(k);
      }
    });
    try {
      await logoutUser();
    } catch (e) {
      console.warn("Firebase sign out failed or already signed out", e);
    }
    setUser(null);
  };

  // Firestore update wrappers to reflect real-time cloud operations
  const handleUpdateBudgetItems = async (items: BudgetItem[]) => {
    if (user?.isDemo) {
      setBudgetItems(items);
      saveCurrentLocalState({ budgetItems: items });
      return;
    }
    // Sync with Firestore collection: delete old ones not in list, and update/set new ones
    try {
      // Find deleted
      const currentItems = budgetItems;
      const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
      for (const item of deleted) {
        await setDoc(doc(db, "weddings", weddingId, "anggaran", item.id), {}); // delete/empty document representation
      }

      // Save/update items
      for (const item of items) {
        await setDoc(doc(db, "weddings", weddingId, "anggaran", item.id), item);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateGuests = async (items: Guest[]) => {
    if (user?.isDemo) {
      setGuests(items);
      saveCurrentLocalState({ guests: items });
      return;
    }
    try {
      const currentItems = guests;
      const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
      for (const item of deleted) {
        await setDoc(doc(db, "weddings", weddingId, "tamu", item.id), {});
      }

      for (const item of items) {
        await setDoc(doc(db, "weddings", weddingId, "tamu", item.id), item);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateVendors = async (items: Vendor[]) => {
    if (user?.isDemo) {
      setVendors(items);
      const currentItems = vendors;
      
      // Look for vendor status changes to notify instantly
      const changedStatusVendors = items.filter(ni => {
        const original = currentItems.find(ci => ci.id === ni.id);
        return original && original.status !== ni.status;
      });

      let updatedNotifs = [...notifications];
      for (const item of changedStatusVendors) {
        const notification: NotificationItem = {
          id: crypto.randomUUID(),
          title: "Status Vendor Diperbarui",
          message: `Vendor "${item.name}" kini berubah status kerja sama menjadi: "${item.status}"`,
          type: "vendor",
          createdAt: new Date().toLocaleTimeString(),
          read: false
        };
        updatedNotifs = [notification, ...updatedNotifs];
      }
      if (changedStatusVendors.length > 0) {
        setNotifications(updatedNotifs);
      }
      saveCurrentLocalState({ vendors: items, notifications: updatedNotifs });
      return;
    }
    try {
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
        await setDoc(doc(db, "weddings", weddingId, "notifikasi", notification.id), notification);
      }

      const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
      for (const item of deleted) {
        await setDoc(doc(db, "weddings", weddingId, "vendors", item.id), {});
      }

      for (const item of items) {
        await setDoc(doc(db, "weddings", weddingId, "vendors", item.id), item);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateDocuments = async (items: KUADocument[]) => {
    if (user?.isDemo) {
      setKuaDocs(items);
      saveCurrentLocalState({ kuaDocs: items });
      return;
    }
    try {
      const currentItems = kuaDocs;
      const deleted = currentItems.filter(ci => !items.some(ni => ni.id === ci.id));
      for (const item of deleted) {
        await setDoc(doc(db, "weddings", weddingId, "dokumenKUA", item.id), {});
      }

      for (const item of items) {
        await setDoc(doc(db, "weddings", weddingId, "dokumenKUA", item.id), item);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdatePartnerEmail = async (email: string) => {
    if (!weddingDetails) return;
    if (user?.isDemo) {
      const updated = { ...weddingDetails, partnerEmail: email };
      setWeddingDetails(updated);
      saveCurrentLocalState({ weddingDetails: updated });
      return;
    }
    try {
      await updateDoc(doc(db, "weddings", weddingId), { partnerEmail: email });
    } catch (err) {
      console.error(err);
    }
  };

  const handleJoinWeddingId = async (id: string) => {
    if (user?.isDemo) {
      setWeddingId(id);
      localStorage.setItem(`wedding_id_mempelai.tamu@demo.com`, id);
      loadLocalDemoData(id);
      alert("Berhasil terhubung ke database pernikahan pasangan Anda!");
      return;
    }
    try {
      const docSnap = await getDoc(doc(db, "weddings", id));
      if (docSnap.exists()) {
        setWeddingId(id);
        if (user) {
          localStorage.setItem(`wedding_id_${user.email || user.uid}`, id);
        }
        alert("Berhasil terhubung ke database pernikahan pasangan Anda!");
      } else {
        alert("ID pernikahan tidak ditemukan. Pastikan kodenya benar.");
      }
    } catch (err) {
      alert("Kesalahan pencarian database.");
    }
  };

  const handleCreateNewWedding = async () => {
    if (window.confirm("Buat rencana pernikahan baru? Rencana saat ini akan dicadangkan.")) {
      const newId = `wedding-${crypto.randomUUID().substring(0, 8)}`;
      if (user?.isDemo) {
        setWeddingId(newId);
        localStorage.setItem(`wedding_id_mempelai.tamu@demo.com`, newId);
        loadLocalDemoData(newId);
        return;
      }
      const userEmail = user?.email || `anon-${user?.uid}`;
      await createSeedWedding(newId, userEmail);
      setWeddingId(newId);
      localStorage.setItem(`wedding_id_${userEmail}`, newId);
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    if (user?.isDemo) {
      const updated = notifications.map(n => n.id === id ? { ...n, read: true } : n);
      setNotifications(updated);
      saveCurrentLocalState({ notifications: updated });
      return;
    }
    try {
      await updateDoc(doc(db, "weddings", weddingId, "notifikasi", id), { read: true });
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAllNotif = async () => {
    if (user?.isDemo) {
      setNotifications([]);
      saveCurrentLocalState({ notifications: [] });
      return;
    }
    try {
      for (const n of notifications) {
        await setDoc(doc(db, "weddings", weddingId, "notifikasi", n.id), {});
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateTotalBudget = async (total: number) => {
    if (!weddingDetails) return;
    if (user?.isDemo) {
      const updated = { ...weddingDetails, budgetTotal: total };
      setWeddingDetails(updated);
      saveCurrentLocalState({ weddingDetails: updated });
      return;
    }
    try {
      await updateDoc(doc(db, "weddings", weddingId), { budgetTotal: total });
    } catch (err) {
      console.error(err);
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
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        <Heart className="w-12 h-12 text-rose-500 fill-rose-500 animate-bounce mb-3" />
        <h3 className="text-base font-bold text-gray-800">Menyiapkan Perencana Pernikahan...</h3>
        <p className="text-xs text-gray-400 mt-1">Mengoneksikan sinkronisasi cloud real-time secara aman</p>
      </div>
    );
  }

  // Not logged in view
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-100 p-8 shadow-xl text-center space-y-6">
          <div className="inline-flex p-4 rounded-full bg-rose-50 text-rose-500">
            <Heart className="w-12 h-12 fill-rose-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Wedding Planner</h1>
            <p className="text-xs text-gray-500 mt-1">Aplikasi Perencanaan & Sinkronisasi Pernikahan Impian 1 Tahun Kedepan</p>
          </div>

          <div className="bg-rose-50/50 p-4 rounded-xl text-left border border-rose-100/50 text-xs text-rose-800 space-y-2">
            <p className="font-semibold flex items-center gap-1">
              <ShieldCheck className="w-4 h-4" /> Fitur Rencana Pernikahan Unggulan:
            </p>
            <ul className="list-disc list-inside space-y-1 text-gray-700">
              <li>Komparasi vendor riset side-by-side</li>
              <li>Enkripsi berkas KUA privat & tanda terima aman</li>
              <li>Pengingat jatuh tempo cicilan termin otomatis</li>
              <li>Kolaborasi instan real-time dengan pasangan</li>
              <li>Sinkronisasi kalender HP via Google Calendar</li>
            </ul>
          </div>

          <div className="space-y-3">
            {/* Standard GSI style button */}
            <button
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 font-bold py-3 px-4 rounded-xl transition shadow-sm text-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Masuk dengan Akun Google
            </button>

            <button
              onClick={handleDemoLogin}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold py-3 px-4 rounded-xl transition text-xs"
            >
              Coba Mode Tamu (Tanpa Login)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Logged in Main shell view
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <style dangerouslySetInnerHTML={{ __html: injectThemeStyles() }} />
      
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
          <div className="p-2 bg-rose-500 text-white rounded-xl">
            <Heart className="w-5 h-5 fill-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-900 text-base">Wedding Planner</h1>
            <p className="text-[10px] text-gray-500 flex items-center gap-1 font-mono">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Cloud Sync: {weddingId.substring(0, 12)}...
            </p>
          </div>
          <button
            onClick={() => setIsDashboardCollapsed(!isDashboardCollapsed)}
            className="ml-3 p-1.5 rounded-lg bg-gray-50 hover:bg-rose-50 text-gray-500 hover:text-rose-600 transition flex items-center gap-1.5 text-[11px] font-bold border border-gray-100 shadow-3xs"
            title={isDashboardCollapsed ? "Tampilkan Dashboard" : "Sembunyikan Dashboard"}
          >
            {isDashboardCollapsed ? <ChevronDown className="w-4 h-4 text-rose-500 animate-pulse" /> : <ChevronUp className="w-4 h-4" />}
            <span>{isDashboardCollapsed ? "Tampilkan Dashboard" : "Sembunyikan Dashboard"}</span>
          </button>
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

      {/* Top Wedding Progress Bar Widget */}
      {!isDashboardCollapsed && (
        <section className="bg-white border-b border-gray-100 py-5 px-6 shrink-0 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-gray-500">Mempelai & Rencana Tanggal</h2>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-base font-bold text-gray-800">
                {weddingDetails?.ownerName || "Bride"} & {weddingDetails?.partnerName || "Groom"}
              </span>
            </div>
            
            {isEditingDate ? (
              <div className="flex items-center gap-2 mt-1">
                <input 
                  type="date"
                  className="border border-gray-300 rounded px-2 py-1 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                  value={weddingDetails?.weddingDate || "2027-07-05"}
                  onChange={(e) => {
                    handleUpdateWeddingDate(e.target.value);
                    setIsEditingDate(false);
                  }}
                  onBlur={() => setIsEditingDate(false)}
                  autoFocus
                />
                <button 
                  onClick={() => setIsEditingDate(false)}
                  className="text-[10px] text-gray-400 hover:text-gray-600"
                >
                  Batal
                </button>
              </div>
            ) : (
              <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1.5 group">
                <span>💍 Hari Pernikahan: {formatWeddingDateAndCountdown(weddingDetails?.weddingDate)}</span>
                <button 
                  onClick={() => setIsEditingDate(true)}
                  className="p-1 rounded hover:bg-rose-50 text-rose-400 hover:text-rose-600 transition"
                  title="Ubah Tanggal Pernikahan"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </p>
            )}
          </div>

          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-gray-500">Progress Penyerapan Anggaran</h2>
            <div className="mt-1 flex justify-between items-baseline">
              <span className="text-sm font-bold text-gray-800">
                {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(spentAmount)}
              </span>
              <span className="text-xs text-gray-400">Limit: {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(totalBudget)}</span>
            </div>
            <div className="w-full bg-gray-100 h-2 rounded-full mt-1.5 overflow-hidden">
              <div 
                style={{ width: `${Math.min(100, (spentAmount / (totalBudget || 1)) * 100)}%` }}
                className={`h-full rounded-full ${spentAmount > totalBudget ? "bg-rose-600" : "bg-rose-500"}`}
              />
            </div>
          </div>

          <div className="bg-rose-50/40 p-3 rounded-xl border border-rose-100 flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-rose-500 shrink-0" />
            <div>
              <p className="text-xs font-bold text-rose-800">Tips Perencanaan Minggu Ini</p>
              <p className="text-[10px] text-gray-600 mt-0.5">"Lengkapi berkas N1 KUA dan selesaikan review komparasi vendor katering sebelum akhir bulan."</p>
            </div>
          </div>
        </section>
      )}

      {/* Collapsible Top Menu Perencanaan & Theme Setup */}
      {!isDashboardCollapsed && (
        <section className="bg-white border-b border-gray-100 py-3 px-6 shrink-0 shadow-sm">
          <div className="max-w-7xl mx-auto flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button 
                onClick={() => {
                  setIsMenuExpanded(!isMenuExpanded);
                  if (isThemeSetupOpen) setIsThemeSetupOpen(false);
                }}
                className="flex items-center gap-2 text-left focus:outline-none hover:bg-slate-50/50 p-1 rounded-lg transition"
              >
                <span className="w-1.5 h-4 bg-rose-500 rounded-full"></span>
                <h2 className="text-xs font-mono uppercase tracking-wider text-gray-500 font-bold">MENU PERENCANAAN</h2>
                <div className="flex items-center gap-1.5 text-xs text-rose-500 font-semibold ml-2">
                  {isMenuExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {/* Coolors.co-style Theme Setup Button */}
              <button
                onClick={() => {
                  setIsThemeSetupOpen(!isThemeSetupOpen);
                  if (isMenuExpanded) setIsMenuExpanded(false);
                }}
                className="flex items-center gap-1.5 bg-slate-50 hover:bg-rose-50/40 text-gray-600 hover:text-rose-600 border border-slate-100 hover:border-rose-100 rounded-lg px-3 py-1.5 text-xs font-semibold transition self-start sm:self-auto"
              >
                <Sparkles className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
                <span>Setup Warna Tema Website</span>
                {isThemeSetupOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {isMenuExpanded && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 animate-fadeIn pt-1">
                {TABS.map(tab => {
                  const Icon = tab.icon;
                  const isUnreadNotif = tab.id === "notifications" && notifications.filter(n => !n.read).length > 0;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                        activeTab === tab.id 
                          ? "bg-rose-500 text-white shadow-sm shadow-rose-200" 
                          : "text-gray-600 bg-slate-50/60 border border-slate-100 hover:bg-rose-50/40 hover:text-rose-600 hover:border-rose-100"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                      {isUnreadNotif && (
                        <span className={`w-2 h-2 rounded-full shrink-0 ${activeTab === tab.id ? "bg-white" : "bg-rose-500 animate-pulse"}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {isThemeSetupOpen && (
              <div className="bg-slate-50/60 border border-slate-100 p-4 rounded-2xl animate-fadeIn space-y-4 pt-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-gray-800">Palet Warna Estetik (Gaya Coolors.co)</h3>
                    <p className="text-[10px] text-gray-400">Pilih palet harmonis di bawah untuk mengubah seluruh warna tema website secara instan.</p>
                  </div>
                  <button
                    onClick={() => {
                      const randomIdx = Math.floor(Math.random() * PALETTES.length);
                      setActivePalette(PALETTES[randomIdx]);
                      localStorage.setItem("wedding_theme_palette", JSON.stringify(PALETTES[randomIdx]));
                    }}
                    className="bg-white border border-gray-200 hover:border-rose-300 hover:text-rose-500 text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1 shadow-sm"
                  >
                    🎲 Palet Acak (Random)
                  </button>
                </div>

                {/* Grid of Curated Palettes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PALETTES.map(p => {
                    const isSelected = activePalette.name === p.name;
                    return (
                      <button
                        key={p.name}
                        onClick={() => {
                          setActivePalette(p);
                          localStorage.setItem("wedding_theme_palette", JSON.stringify(p));
                        }}
                        className={`p-3 rounded-xl bg-white border text-left flex flex-col justify-between gap-2.5 transition group ${
                          isSelected 
                            ? "border-rose-500 ring-2 ring-rose-200" 
                            : "border-gray-100 hover:border-rose-200"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[11px] font-bold text-gray-800 group-hover:text-rose-500 transition">{p.name}</span>
                          {isSelected && (
                            <span className="bg-rose-500 text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded-full">AKTIF</span>
                          )}
                        </div>
                        
                        {/* Coolors-style color bands */}
                        <div className="flex h-6 w-full rounded-lg overflow-hidden border border-gray-100/30">
                          {/* Render key color bands from palette */}
                          {[p.colors[1], p.colors[3], p.colors[5], p.colors[7], p.colors[9]].map((color, cidx) => (
                            <div 
                              key={cidx} 
                              style={{ backgroundColor: color }} 
                              className="flex-1 hover:scale-105 transition"
                              title={color}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}



      {/* Main layout */}
      <div className="flex-1 flex overflow-hidden">

        {/* Mobile bottom navigation fallback */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-40 grid grid-cols-7 py-2 shrink-0 shadow-lg">
          {TABS.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center text-[9px] font-medium transition ${
                  activeTab === tab.id ? "text-rose-500" : "text-gray-400"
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
            />
          )}

          {activeTab === "vendors" && (
            <VendorComparison
              vendors={vendors}
              onUpdateVendors={handleUpdateVendors}
              onSyncToGoogleCalendar={syncToGoogleCalendar}
              isCalendarAuthenticated={!!googleAccessToken}
              onAuthenticateCalendar={handleGoogleLogin}
            />
          )}

          {activeTab === "selected_vendors" && (
            <SelectedVendors
              vendors={vendors}
              onUpdateVendors={handleUpdateVendors}
            />
          )}

          {activeTab === "guests" && (
            <GuestList
              guests={guests}
              onUpdateGuests={handleUpdateGuests}
            />
          )}

          {activeTab === "kua" && (
            <KUADocuments
              documents={kuaDocs}
              onUpdateDocuments={handleUpdateDocuments}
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
