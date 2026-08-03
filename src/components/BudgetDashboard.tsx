import React, { useState } from "react";
import { 
  Plus, 
  Trash2, 
  DollarSign, 
  TrendingUp, 
  PieChart as PieIcon, 
  Calendar, 
  FileText, 
  Lock,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle,
  Download,
  ArrowUpRight,
  ArrowDownLeft,
  Camera,
  Image as ImageIcon,
  Pencil,
  X as XIcon
} from "lucide-react";
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from "recharts";
import { BudgetItem, Payment, Transaction } from "../types";
import { jsPDF } from "jspdf";

interface BudgetDashboardProps {
  budgetItems: BudgetItem[];
  totalBudget: number;
  onUpdateBudgetItems: (items: BudgetItem[]) => void;
  onUpdateTotalBudget: (total: number) => void;
  weddingDate?: string;
  weddingDetails?: any;
  permission?: "none" | "view" | "edit";
  transactions?: Transaction[];
  onUpdateTransactions?: (items: Transaction[]) => void;
}

const CATEGORIES = [
  "Catering",
  "Dekorasi",
  "MUA",
  "Busana",
  "Entertainment",
  "Souvenir",
  "Dokumentasi",
  "Lainnya"
];

const COLORS = [
  "#F43F5E", // rose-500
  "#3B82F6", // blue-500
  "#10B981", // emerald-500
  "#F59E0B", // amber-500
  "#8B5CF6", // violet-500
  "#EC4899", // pink-500
  "#14B8A6", // teal-500
  "#6B7280"  // gray-500
];

export default function BudgetDashboard({
  budgetItems,
  totalBudget,
  onUpdateBudgetItems,
  onUpdateTotalBudget,
  weddingDate,
  weddingDetails,
  permission = "edit",
  transactions = [],
  onUpdateTransactions = () => {}
}: BudgetDashboardProps) {
  const isReadOnly = permission === "view";
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState(CATEGORIES[0]);
  const [newItemAllocated, setNewItemAllocated] = useState("");
  const [newItemNotes, setNewItemNotes] = useState("");

  const [editingTotalBudget, setEditingTotalBudget] = useState(false);
  const [tempTotalBudget, setTempTotalBudget] = useState(totalBudget.toString());

  // Payment dialog state
  const [selectedItemForPayment, setSelectedItemForPayment] = useState<BudgetItem | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDesc, setPaymentDesc] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().substring(0, 10));
  const [receiptSimulated, setReceiptSimulated] = useState<string | null>(null);

  // Live Countdown state and tick
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false });

  // Sub-tab selection: "anggaran" or "transaksi"
  const [subTab, setSubTab] = useState<"anggaran" | "transaksi">("anggaran");

  // Transaction module states
  const [isTransModalOpen, setIsTransModalOpen] = useState(false);
  const [editingTransId, setEditingTransId] = useState<string | null>(null);
  const [transType, setTransType] = useState<"pemasukan" | "pengeluaran">("pengeluaran");
  const [transCategory, setTransCategory] = useState("Catering");
  const [transAmount, setTransAmount] = useState("");
  const [transDate, setTransDate] = useState(new Date().toISOString().substring(0, 10));
  const [transDesc, setTransDesc] = useState("");
  const [transNotes, setTransNotes] = useState("");
  const [transPhotos, setTransPhotos] = useState<string[]>([]);
  const [isResizing, setIsResizing] = useState(false);
  
  // Photo Lightbox modal
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  
  // Filter and search
  const [transFilterType, setTransFilterType] = useState<"semua" | "pemasukan" | "pengeluaran">("semua");
  const [transFilterCategory, setTransFilterCategory] = useState<string>("semua");
  const [transSearch, setTransSearch] = useState("");

  // Helper to resize and compress multiple images to base64
  const resizeAndCompressImage = (file: File, maxWidth: number, maxHeight: number, quality: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Gagal memuat context canvas"));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const base64 = canvas.toDataURL("image/jpeg", quality);
          resolve(base64);
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setIsResizing(true);
    const filesArray: File[] = Array.from(e.target.files);
    const resizedImages: string[] = [];

    for (const file of filesArray) {
      try {
        const resized = await resizeAndCompressImage(file, 800, 800, 0.7); // medium quality resize
        resizedImages.push(resized);
      } catch (err) {
        console.error("Gagal mengubah ukuran foto:", err);
      }
    }

    setTransPhotos((prev) => [...prev, ...resizedImages]);
    setIsResizing(false);
  };

  // Add or Edit Transaction
  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transAmount || !transDate || !transDesc) return;

    const amountNum = parseFloat(transAmount);
    if (isNaN(amountNum) || amountNum <= 0) return;

    let updatedList: Transaction[] = [...transactions];

    if (editingTransId) {
      // Edit existing transaction
      updatedList = updatedList.map((t) =>
        t.id === editingTransId
          ? {
              ...t,
              type: transType,
              category: transCategory,
              amount: amountNum,
              date: transDate,
              description: transDesc,
              notes: transNotes,
              photos: transPhotos,
            }
          : t
      );
    } else {
      // Create new transaction
      const newTrans: Transaction = {
        id: "t_" + Date.now(),
        type: transType,
        category: transCategory,
        amount: amountNum,
        date: transDate,
        description: transDesc,
        notes: transNotes,
        photos: transPhotos,
        createdAt: new Date().toISOString(),
      };
      updatedList.push(newTrans);
    }

    onUpdateTransactions(updatedList);
    resetTransForm();
  };

  const resetTransForm = () => {
    setIsTransModalOpen(false);
    setEditingTransId(null);
    setTransType("pengeluaran");
    setTransCategory("Catering");
    setTransAmount("");
    setTransDate(new Date().toISOString().substring(0, 10));
    setTransDesc("");
    setTransNotes("");
    setTransPhotos([]);
  };

  const handleEditClick = (t: Transaction) => {
    setEditingTransId(t.id);
    setTransType(t.type);
    setTransCategory(t.category);
    setTransAmount(t.amount.toString());
    setTransDate(t.date);
    setTransDesc(t.description);
    setTransNotes(t.notes || "");
    setTransPhotos(t.photos || []);
    setIsTransModalOpen(true);
  };

  const handleDeleteTransaction = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus transaksi ini?")) {
      const filtered = transactions.filter((t) => t.id !== id);
      onUpdateTransactions(filtered);
    }
  };

  React.useEffect(() => {
    const targetStr = weddingDate ? `${weddingDate}T00:00:00` : "2027-07-05T00:00:00";
    const target = new Date(targetStr);
    
    const updateCountdown = () => {
      const now = new Date();
      const diff = target.getTime() - now.getTime();
      
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true });
        return;
      }
      
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      
      setTimeLeft({ days, hours, minutes, seconds, isPast: false });
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [weddingDate]);

  // Statistics
  const totalAllocated = budgetItems.reduce((acc, item) => acc + item.allocated, 0);
  const totalSpent = budgetItems.reduce((acc, item) => {
    const itemPayments = item.payments?.reduce((pAcc, p) => pAcc + p.amount, 0) || 0;
    return acc + itemPayments;
  }, 0);
  const remainingBudget = totalBudget - totalSpent;

  // PDF Export logic
  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF();
      
      // Title and header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(244, 63, 94); // rose-500
      doc.text("LAPORAN ANGGARAN PERNIKAHAN", 20, 20);
      
      // Divider line
      doc.setDrawColor(244, 63, 94);
      doc.setLineWidth(1);
      doc.line(20, 24, 190, 24);
      
      // Wedding Details Box
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Rencana Pernikahan: ${weddingDetails?.ownerName || "Andi"} & ${weddingDetails?.partnerName || "Tias"}`, 20, 31);
      
      const formatStringDate = weddingDetails?.weddingDate 
        ? new Date(weddingDetails.weddingDate).toLocaleDateString("id-ID", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
        : "Senin, 5 Juli 2027";
      doc.text(`Tanggal Pernikahan: ${formatStringDate}`, 20, 37);
      doc.text(`Dokumen Dibuat: ${new Date().toLocaleDateString("id-ID")}`, 20, 43);
      
      // Summary Cards
      doc.setFillColor(248, 250, 252);
      doc.rect(20, 49, 170, 28, "F");
      doc.setDrawColor(226, 232, 240);
      doc.rect(20, 49, 170, 28, "S");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(51, 65, 85);
      doc.text("RINGKASAN KEUANGAN:", 25, 55);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(`Total Limit Anggaran:  ${formatRupiah(totalBudget)}`, 25, 61);
      doc.text(`Terencana (Alokasi):   ${formatRupiah(totalAllocated)}`, 25, 66);
      doc.text(`Realisasi Terbayar:    ${formatRupiah(totalSpent)}`, 25, 71);
      
      doc.setFont("helvetica", "bold");
      doc.text(`Sisa Anggaran:         ${formatRupiah(remainingBudget)}`, 110, 61);
      doc.text(`Progress Pelunasan:    ${totalAllocated > 0 ? Math.round((totalSpent / totalAllocated) * 100) : 0}%`, 110, 66);
      
      // Table Header
      let y = 85;
      doc.setFillColor(244, 63, 94); // Rose-500
      doc.rect(20, y, 170, 8, "F");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text("NAMA ITEM", 23, y + 5.5);
      doc.text("KATEGORI", 75, y + 5.5);
      doc.text("ALOKASI (Rp)", 125, y + 5.5, { align: "right" });
      doc.text("TERBAYAR (Rp)", 158, y + 5.5, { align: "right" });
      doc.text("STATUS", 185, y + 5.5, { align: "right" });
      
      // Table rows
      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);
      
      budgetItems.forEach((item, index) => {
        y += 8;
        
        // Alternating row background
        if (index % 2 === 1) {
          doc.setFillColor(250, 250, 250);
          doc.rect(20, y, 170, 8, "F");
        }
        
        const paidItem = item.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
        doc.text(item.itemName.substring(0, 28), 23, y + 5.5);
        doc.text(item.category, 75, y + 5.5);
        doc.text(formatRupiah(item.allocated).replace("Rp", "").trim(), 125, y + 5.5, { align: "right" });
        doc.text(formatRupiah(paidItem).replace("Rp", "").trim(), 158, y + 5.5, { align: "right" });
        doc.text(item.status, 185, y + 5.5, { align: "right" });
        
        // Draw bottom cell lines
        doc.setDrawColor(241, 245, 249);
        doc.setLineWidth(0.5);
        doc.line(20, y + 8, 190, y + 8);
      });
      
      // Footer text
      y += 18;
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text("Laporan ini diunduh secara instan dari aplikasi Wedding Planner Cloud Anda.", 20, Math.min(280, y));
      
      doc.save(`Laporan_Anggaran_${weddingDetails?.id || "Pernikahan"}.pdf`);
    } catch (error) {
      console.error("Gagal membuat PDF:", error);
      alert("Terjadi kesalahan saat mengekspor PDF.");
    }
  };

  // Pie chart data
  const categoryData = CATEGORIES.map(cat => {
    const value = budgetItems
      .filter(item => item.category === cat)
      .reduce((acc, item) => acc + item.allocated, 0);
    return { name: cat, value };
  }).filter(d => d.value > 0);

  // Bar chart data for monthly expenditures
  const getMonthlySpentData = () => {
    const monthlyMap: { [key: string]: number } = {};
    budgetItems.forEach(item => {
      item.payments?.forEach(p => {
        if (p.date) {
          const monthYear = p.date.substring(0, 7); // YYYY-MM
          monthlyMap[monthYear] = (monthlyMap[monthYear] || 0) + p.amount;
        }
      });
    });

    const months = Object.keys(monthlyMap).sort();
    if (months.length === 0) {
      // Return dummy data if no payments yet
      return [{ name: "Belum Ada Transaksi", Pengeluaran: 0 }];
    }

    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", 
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
    ];

    return months.map(m => {
      const [year, month] = m.split("-");
      const label = `${monthNames[parseInt(month) - 1]} ${year}`;
      return {
        name: label,
        Pengeluaran: monthlyMap[m]
      };
    });
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  };

  const handleSaveTotalBudget = () => {
    const val = parseFloat(tempTotalBudget);
    if (!isNaN(val) && val >= 0) {
      onUpdateTotalBudget(val);
      setEditingTotalBudget(false);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !newItemAllocated) return;

    const allocatedNum = parseFloat(newItemAllocated);
    if (isNaN(allocatedNum) || allocatedNum < 0) return;

    const newItem: BudgetItem = {
      id: crypto.randomUUID(),
      itemName: newItemName,
      category: newItemCategory,
      allocated: allocatedNum,
      actual: 0,
      status: "Draft",
      notes: newItemNotes,
      payments: []
    };

    onUpdateBudgetItems([...budgetItems, newItem]);
    setNewItemName("");
    setNewItemAllocated("");
    setNewItemNotes("");
    setIsAddingItem(false);
  };

  const handleDeleteItem = (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus pos anggaran ini?")) {
      onUpdateBudgetItems(budgetItems.filter(item => item.id !== id));
    }
  };

  const handleAddPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemForPayment || !paymentAmount) return;

    const amt = parseFloat(paymentAmount);
    if (isNaN(amt) || amt <= 0) return;

    const newPayment: Payment = {
      id: crypto.randomUUID(),
      amount: amt,
      date: paymentDate,
      description: paymentDesc || "Pembayaran Parsial",
      receiptUrl: receiptSimulated || undefined
    };

    const updatedItems = budgetItems.map(item => {
      if (item.id === selectedItemForPayment.id) {
        const payments = [...(item.payments || []), newPayment];
        const currentSpent = payments.reduce((acc, p) => acc + p.amount, 0);
        let status: "Draft" | "DP" | "Lunas" = "Draft";
        if (currentSpent >= item.allocated) {
          status = "Lunas";
        } else if (currentSpent > 0) {
          status = "DP";
        }
        return {
          ...item,
          payments,
          actual: currentSpent,
          status
        };
      }
      return item;
    });

    onUpdateBudgetItems(updatedItems);
    setPaymentAmount("");
    setPaymentDesc("");
    setReceiptSimulated(null);
    setSelectedItemForPayment(null);
  };

  const simulateReceiptUpload = () => {
    // Simulating file upload base64 image or file path representation
    const receipts = [
      "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&q=80&w=600",
      "https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?auto=format&fit=crop&q=80&w=600"
    ];
    const randomReceipt = receipts[Math.floor(Math.random() * receipts.length)];
    setReceiptSimulated(randomReceipt);
  };

  return (
    <div id="budget-dashboard-section" className="space-y-6">
      {isReadOnly && (
        <div className="bg-blue-50 border border-blue-100 p-3.5 rounded-xl flex items-center justify-between text-blue-800 text-xs font-semibold animate-fadeIn">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-blue-500" />
            <span>Mode Lihat Saja (Read-Only) — Hak akses Anda dibatasi untuk melihat rincian anggaran saja.</span>
          </div>
          <span className="bg-blue-500 text-white font-mono text-[9px] px-2.5 py-0.5 rounded-full font-bold">AKSES TERBATAS</span>
        </div>
      )}
      {/* Wedding H-Day Countdown Block */}
      <div className="bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-10 pointer-events-none">
          <svg className="w-64 h-64 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
        </div>
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-1 text-center md:text-left">
            <span className="bg-white/20 text-white text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full backdrop-blur-xs">
              Menuju Hari H Pernikahan 💍
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-2">
              {weddingDetails?.ownerName || "Andi"} & {weddingDetails?.partnerName || "Tias"}
            </h2>
            <p className="text-xs text-rose-50/90 font-mono">
              📍 {weddingDetails?.weddingDate ? new Date(weddingDetails.weddingDate).toLocaleDateString("id-ID", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "Senin, 5 Juli 2027"}
            </p>
          </div>

          {/* Countdown Clock Display */}
          <div className="flex gap-2 sm:gap-4 items-center">
            {timeLeft.isPast ? (
              <div className="text-lg font-bold bg-white/15 px-6 py-3 rounded-xl backdrop-blur-xs">
                Acara Telah Berlangsung! 🎉 Selamat Berbahagia! ❤️
              </div>
            ) : (
              <>
                {/* Days */}
                <div className="bg-white/15 backdrop-blur-xs border border-white/20 px-3 py-2 sm:px-4 sm:py-3 rounded-2xl text-center w-16 sm:w-20 shadow-lg">
                  <span className="block text-xl sm:text-3xl font-black font-mono tracking-tight">{timeLeft.days}</span>
                  <span className="block text-[9px] uppercase font-bold tracking-wider opacity-80 mt-0.5">Hari</span>
                </div>
                <span className="text-lg sm:text-2xl font-bold opacity-80 font-mono">:</span>
                {/* Hours */}
                <div className="bg-white/15 backdrop-blur-xs border border-white/20 px-3 py-2 sm:px-4 sm:py-3 rounded-2xl text-center w-16 sm:w-20 shadow-lg">
                  <span className="block text-xl sm:text-3xl font-black font-mono tracking-tight">
                    {String(timeLeft.hours).padStart(2, "0")}
                  </span>
                  <span className="block text-[9px] uppercase font-bold tracking-wider opacity-80 mt-0.5">Jam</span>
                </div>
                <span className="text-lg sm:text-2xl font-bold opacity-80 font-mono">:</span>
                {/* Minutes */}
                <div className="bg-white/15 backdrop-blur-xs border border-white/20 px-3 py-2 sm:px-4 sm:py-3 rounded-2xl text-center w-16 sm:w-20 shadow-lg">
                  <span className="block text-xl sm:text-3xl font-black font-mono tracking-tight">
                    {String(timeLeft.minutes).padStart(2, "0")}
                  </span>
                  <span className="block text-[9px] uppercase font-bold tracking-wider opacity-80 mt-0.5">Menit</span>
                </div>
                <span className="text-lg sm:text-2xl font-bold opacity-80 font-mono">:</span>
                {/* Seconds */}
                <div className="bg-white/10 backdrop-blur-xs border border-white/10 px-3 py-2 sm:px-4 sm:py-3 rounded-2xl text-center w-16 sm:w-20 shadow-md">
                  <span className="block text-xl sm:text-3xl font-black font-mono tracking-tight text-amber-200">
                    {String(timeLeft.seconds).padStart(2, "0")}
                  </span>
                  <span className="block text-[9px] uppercase font-bold tracking-wider opacity-80 mt-0.5">Detik</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex border border-rose-100 bg-rose-50/20 p-1 rounded-xl shadow-xs gap-1">
        <button
          onClick={() => setSubTab("anggaran")}
          className={`flex-1 py-3 text-xs font-bold rounded-lg transition duration-200 flex items-center justify-center gap-2 ${
            subTab === "anggaran"
              ? "bg-rose-500 text-white shadow-sm"
              : "text-rose-700 hover:text-rose-900 hover:bg-rose-50"
          }`}
        >
          <PieIcon className="w-4 h-4" />
          Rencana Anggaran & Grafik
        </button>
        <button
          onClick={() => setSubTab("transaksi")}
          className={`flex-1 py-3 text-xs font-bold rounded-lg transition duration-200 flex items-center justify-center gap-2 ${
            subTab === "transaksi"
              ? "bg-rose-500 text-white shadow-sm"
              : "text-rose-700 hover:text-rose-900 hover:bg-rose-50"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Transaksi Kas (Pemasukan & Pengeluaran)
        </button>
      </div>

      {subTab === "anggaran" && (
        <>
          {/* Upper stats summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Wedding Budget */}
        <div className="bg-white p-5 rounded-xl border border-rose-100 shadow-sm relative overflow-hidden">
          <div className="absolute right-2 top-2 w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center">
            <DollarSign className="w-6 h-6 text-rose-500" />
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-gray-500">Total Anggaran Pernikahan</span>
          {editingTotalBudget ? (
            <div className="mt-2 flex gap-2">
              <input
                type="number"
                className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-gray-800"
                value={tempTotalBudget}
                onChange={(e) => setTempTotalBudget(e.target.value)}
              />
              <button 
                onClick={handleSaveTotalBudget}
                className="bg-rose-500 text-white text-xs px-2 py-1 rounded hover:bg-rose-600 transition"
              >
                Simpan
              </button>
            </div>
          ) : (
            <div className="mt-1 flex items-baseline gap-2">
              <h2 className="text-2xl font-semibold text-gray-900">{formatRupiah(totalBudget)}</h2>
              <button 
                onClick={() => {
                  setTempTotalBudget(totalBudget.toString());
                  setEditingTotalBudget(true);
                }}
                className="text-xs text-rose-500 hover:underline"
              >
                Ubah
              </button>
            </div>
          )}
          <p className="text-xs text-gray-400 mt-2">Batas maksimal anggaran pernikahan</p>
        </div>

        {/* Total Allocated */}
        <div className="bg-white p-5 rounded-xl border border-blue-100 shadow-sm relative overflow-hidden">
          <div className="absolute right-2 top-2 w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-blue-500" />
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-gray-500">Terencana (Alokasi)</span>
          <h2 className="text-2xl font-semibold text-gray-900 mt-1">{formatRupiah(totalAllocated)}</h2>
          <div className="flex items-center gap-1 mt-2">
            <span className={`text-xs px-1.5 py-0.5 rounded ${totalAllocated > totalBudget ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"}`}>
              {Math.round((totalAllocated / (totalBudget || 1)) * 100)}% dari limit
            </span>
          </div>
        </div>

        {/* Total Spent */}
        <div className="bg-white p-5 rounded-xl border border-emerald-100 shadow-sm relative overflow-hidden">
          <div className="absolute right-2 top-2 w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center">
            <CheckCircle className="w-6 h-6 text-emerald-500" />
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-gray-500">Total Terbayar</span>
          <h2 className="text-2xl font-semibold text-gray-900 mt-1">{formatRupiah(totalSpent)}</h2>
          <div className="flex items-center gap-1 mt-2">
            <span className="text-xs text-gray-500">
              Progress: {Math.round((totalSpent / (totalAllocated || 1)) * 100)}% dari alokasi
            </span>
          </div>
        </div>

        {/* Remaining */}
        <div className="bg-white p-5 rounded-xl border border-violet-100 shadow-sm relative overflow-hidden">
          <div className="absolute right-2 top-2 w-12 h-12 bg-violet-50 rounded-full flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-violet-500" />
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-gray-500">Sisa Anggaran</span>
          <h2 className={`text-2xl font-semibold mt-1 ${remainingBudget < 0 ? "text-rose-600" : "text-gray-900"}`}>
            {formatRupiah(remainingBudget)}
          </h2>
          <p className="text-xs text-gray-400 mt-2">Sisa dana yang dapat dialokasikan</p>
        </div>
      </div>

      {/* Analytics charts block */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart: Category allocations */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <PieIcon className="w-5 h-5 text-rose-500" />
            <h3 className="text-base font-semibold text-gray-800">Alokasi Anggaran per Kategori</h3>
          </div>
          <div className="h-64 flex items-center justify-center">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => formatRupiah(Number(value))} />
                  <Legend layout="vertical" verticalAlign="middle" align="right" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-gray-400">Belum ada alokasi anggaran yang didaftarkan.</p>
              </div>
            )}
          </div>
        </div>

        {/* Bar Chart: Monthly Expense */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-rose-500" />
            <h3 className="text-base font-semibold text-gray-800">Laporan Pengeluaran Bulanan</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getMonthlySpentData()}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value: any) => formatRupiah(Number(value))} />
                <Bar dataKey="Pengeluaran" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Main Budget Items Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Rencana Pengeluaran & Pembayaran</h3>
            <p className="text-sm text-gray-500">Kelola rincian item, catat cicilan, dan kumpulkan kuitansi pembayaran.</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={handleDownloadPDF}
              className="bg-white border border-gray-200 text-gray-700 flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg hover:bg-gray-50 transition shadow-xs text-sm font-semibold flex-1 sm:flex-initial"
            >
              <Download className="w-4 h-4 text-rose-500" />
              Unduh Laporan PDF
            </button>
            {!isReadOnly && (
              <button
                onClick={() => setIsAddingItem(true)}
                className="bg-rose-500 text-white flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg hover:bg-rose-600 transition shadow-sm text-sm font-semibold flex-1 sm:flex-initial"
              >
                <Plus className="w-4 h-4" />
                Tambah Pos Anggaran
              </button>
            )}
          </div>
        </div>

        {/* Add item form modal/card */}
        {isAddingItem && (
          <form onSubmit={handleAddItem} className="p-5 bg-rose-50/50 border-b border-rose-100 grid grid-cols-1 md:grid-cols-4 gap-4 animate-fadeIn">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Nama Item</label>
              <input
                type="text"
                required
                placeholder="Contoh: DP Gedung"
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                value={newItemName}
                onChange={e => setNewItemName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Kategori</label>
              <select
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white"
                value={newItemCategory}
                onChange={e => setNewItemCategory(e.target.value)}
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Alokasi Anggaran (Rp)</label>
              <input
                type="number"
                required
                placeholder="Contoh: 15000000"
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                value={newItemAllocated}
                onChange={e => setNewItemAllocated(e.target.value)}
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="bg-rose-500 text-white rounded px-4 py-2 text-sm font-medium hover:bg-rose-600 transition w-full"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setIsAddingItem(false)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 rounded px-4 py-2 text-sm transition"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {/* Table list */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-600 text-xs font-mono">
                <th className="p-4">NAMA ITEM</th>
                <th className="p-4">KATEGORI</th>
                <th className="p-4 text-right">ALOKASI</th>
                <th className="p-4 text-right">REALISASI</th>
                <th className="p-4 text-center">STATUS</th>
                <th className="p-4 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {budgetItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-400">
                    Belum ada pos anggaran. Silakan tambahkan baru.
                  </td>
                </tr>
              ) : (
                budgetItems.map(item => {
                  const paidAmount = item.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
                  return (
                    <React.Fragment key={item.id}>
                      <tr className="hover:bg-gray-50/50 transition">
                        <td className="p-4">
                          <p className="font-semibold text-gray-800">{item.itemName}</p>
                          {item.notes && <p className="text-xs text-gray-400">{item.notes}</p>}
                        </td>
                        <td className="p-4">
                          <span className="bg-rose-50 text-rose-600 text-xs px-2.5 py-1 rounded-full font-medium">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-4 text-right font-semibold text-gray-800">
                          {formatRupiah(item.allocated)}
                        </td>
                        <td className="p-4 text-right font-semibold text-emerald-600">
                          {formatRupiah(paidAmount)}
                        </td>
                        <td className="p-4 text-center">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                            item.status === "Lunas" 
                              ? "bg-emerald-50 text-emerald-600" 
                              : item.status === "DP" 
                                ? "bg-amber-50 text-amber-600" 
                                : "bg-gray-100 text-gray-600"
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="p-4">
                          {isReadOnly ? (
                            <div className="text-center text-[10px] text-gray-400 font-mono italic">
                              Hanya Lihat
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => setSelectedItemForPayment(item)}
                                className="text-xs bg-emerald-50 text-emerald-600 px-2 py-1 rounded border border-emerald-100 hover:bg-emerald-100 transition"
                              >
                                Catat Bayar
                              </button>
                              <button
                                onClick={() => handleDeleteItem(item.id)}
                                className="text-gray-400 hover:text-rose-500 p-1 rounded"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                      {/* Sub row showing payments if exists */}
                      {item.payments && item.payments.length > 0 && (
                        <tr className="bg-gray-50/30">
                          <td colSpan={6} className="p-4 pl-8 border-t-0">
                            <div className="border-l-2 border-emerald-500 pl-4 space-y-2">
                              <p className="text-xs font-mono uppercase text-gray-500 font-semibold">Riwayat Pembayaran Parsial:</p>
                              {item.payments.map((pay, i) => (
                                <div key={pay.id || i} className="flex justify-between items-center text-xs text-gray-600 py-1 border-b border-gray-100/60">
                                  <div>
                                    <span className="font-semibold text-emerald-600">{formatRupiah(pay.amount)}</span>
                                    <span className="mx-2 text-gray-300">|</span>
                                    <span>{pay.description}</span>
                                    <span className="mx-2 text-gray-300">|</span>
                                    <span className="text-gray-400">{pay.date}</span>
                                  </div>
                                  {pay.receiptUrl && (
                                    <a
                                      href={pay.receiptUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-rose-500 hover:underline flex items-center gap-1"
                                    >
                                      <FileText className="w-3.5 h-3.5" /> Lihat Kuitansi
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {subTab === "transaksi" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Total Pemasukan */}
            <div className="bg-white p-5 rounded-xl border border-emerald-100 shadow-sm relative overflow-hidden">
              <div className="absolute right-2 top-2 w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center">
                <ArrowUpRight className="w-5 h-5 text-emerald-500" />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-gray-500">Total Pemasukan</span>
              <h3 className="text-xl font-bold text-gray-800 mt-1 font-sans">
                {formatRupiah(transactions.filter(t => t.type === "pemasukan").reduce((sum, t) => sum + t.amount, 0))}
              </h3>
              <p className="text-[10px] text-gray-400 mt-1">Sumbangan, hadiah, atau dana cadangan</p>
            </div>

            {/* Total Pengeluaran */}
            <div className="bg-white p-5 rounded-xl border border-rose-100 shadow-sm relative overflow-hidden">
              <div className="absolute right-2 top-2 w-10 h-10 bg-rose-50 rounded-full flex items-center justify-center">
                <ArrowDownLeft className="w-5 h-5 text-rose-500" />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-gray-500">Total Realisasi Pengeluaran</span>
              <h3 className="text-xl font-bold text-gray-800 mt-1 font-sans">
                {formatRupiah(transactions.filter(t => t.type === "pengeluaran").reduce((sum, t) => sum + t.amount, 0))}
              </h3>
              <p className="text-[10px] text-gray-400 mt-1 font-medium text-rose-500">
                {formatRupiah(budgetItems.reduce((acc, item) => acc + (item.payments?.reduce((sum, p) => sum + p.amount, 0) || 0), 0))} terbayar di Budget Planner
              </p>
            </div>

            {/* Saldo Kas */}
            {(() => {
              const income = transactions.filter(t => t.type === "pemasukan").reduce((sum, t) => sum + t.amount, 0);
              const expense = transactions.filter(t => t.type === "pengeluaran").reduce((sum, t) => sum + t.amount, 0);
              const balance = income - expense;
              return (
                <div className={`p-5 rounded-xl border shadow-sm relative overflow-hidden ${
                  balance >= 0 ? "bg-white border-blue-100" : "bg-red-50 border-red-100"
                }`}>
                  <div className="absolute right-2 top-2 w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-blue-500" />
                  </div>
                  <span className="text-xs font-mono uppercase tracking-wider text-gray-500">Sisa Saldo Kas (Netto)</span>
                  <h3 className={`text-xl font-bold mt-1 font-sans ${balance >= 0 ? "text-blue-600" : "text-red-600"}`}>
                    {formatRupiah(balance)}
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-1">Dana siap pakai yang tersisa saat ini</p>
                </div>
              );
            })()}
          </div>

          {/* Action and Filter bar */}
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {/* Type Filter Buttons */}
              <div className="flex bg-rose-50/50 border border-rose-100 p-1 rounded-lg gap-1">
                {(["semua", "pemasukan", "pengeluaran"] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setTransFilterType(type)}
                    className={`px-3 py-1 text-xs font-bold rounded-md capitalize transition duration-150 ${
                      transFilterType === type
                        ? "bg-rose-500 text-white shadow-xs"
                        : "text-rose-700 hover:text-rose-900"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {/* Category Filter Dropdown */}
              <select
                value={transFilterCategory}
                onChange={(e) => setTransFilterCategory(e.target.value)}
                className="border border-gray-200 rounded-lg text-xs px-2.5 py-1.5 focus:border-rose-300 focus:outline-none bg-white font-medium"
              >
                <option value="semua">Semua Kategori</option>
                {Array.from(new Set(transactions.map((t) => t.category))).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Search and Add Buttons */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:flex-none">
                <input
                  type="text"
                  placeholder="Cari transaksi..."
                  value={transSearch}
                  onChange={(e) => setTransSearch(e.target.value)}
                  className="w-full md:w-60 border border-gray-200 rounded-lg text-xs px-3 py-2 pl-8 focus:border-rose-300 focus:outline-none"
                />
                <DollarSign className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              </div>

              {!isReadOnly && (
                <button
                  onClick={() => setIsTransModalOpen(true)}
                  className="bg-rose-500 text-white font-semibold text-xs px-4 py-2 rounded-lg hover:bg-rose-600 transition flex items-center gap-1.5 shadow-sm shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Transaksi Kas
                </button>
              )}
            </div>
          </div>

          {/* Transaction Grid/List */}
          {(() => {
            const filtered = transactions.filter((t) => {
              const matchType = transFilterType === "semua" || t.type === transFilterType;
              const matchCat = transFilterCategory === "semua" || t.category === transFilterCategory;
              const matchSearch =
                !transSearch ||
                t.description.toLowerCase().includes(transSearch.toLowerCase()) ||
                (t.notes || "").toLowerCase().includes(transSearch.toLowerCase()) ||
                t.category.toLowerCase().includes(transSearch.toLowerCase());
              return matchType && matchCat && matchSearch;
            });

            if (filtered.length === 0) {
              return (
                <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border">
                    <TrendingUp className="w-8 h-8 text-gray-300" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-700">Belum Ada Transaksi Kas</h3>
                  <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                    Mulai catat transaksi pemasukan (hadiah/sponsor) dan pengeluaran harian budgeting Anda untuk memantau sisa saldo kas secara akurat.
                  </p>
                </div>
              );
            }

            return (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-3.5 px-5">Tanggal</th>
                        <th className="py-3.5 px-5">Tipe</th>
                        <th className="py-3.5 px-5">Kategori & Deskripsi</th>
                        <th className="py-3.5 px-5 text-right">Jumlah</th>
                        <th className="py-3.5 px-5">Foto Lampiran</th>
                        {!isReadOnly && <th className="py-3.5 px-5 text-center">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-xs">
                      {filtered.map((t) => (
                        <tr key={t.id} className="hover:bg-gray-50/40 transition">
                          <td className="py-4 px-5 text-gray-500 whitespace-nowrap font-mono">{t.date}</td>
                          <td className="py-4 px-5">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                              t.type === "pemasukan"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                : "bg-rose-50 text-rose-700 border border-rose-100"
                            }`}>
                              {t.type === "pemasukan" ? (
                                <>
                                  <ArrowUpRight className="w-2.5 h-2.5" />
                                  Pemasukan
                                </>
                              ) : (
                                <>
                                  <ArrowDownLeft className="w-2.5 h-2.5" />
                                  Pengeluaran
                                </>
                              )}
                            </span>
                          </td>
                          <td className="py-4 px-5">
                            <div className="font-bold text-gray-800">{t.description}</div>
                            <div className="text-[10px] text-gray-400 font-medium flex items-center gap-1 mt-0.5">
                              <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-md font-semibold text-[9px]">
                                {t.category}
                              </span>
                              {t.notes && <span className="opacity-85">• {t.notes}</span>}
                            </div>
                          </td>
                          <td className="py-4 px-5 text-right font-bold text-gray-900 whitespace-nowrap font-mono">
                            <span className={t.type === "pemasukan" ? "text-emerald-600" : "text-gray-900"}>
                              {t.type === "pemasukan" ? "+" : "-"} {formatRupiah(t.amount)}
                            </span>
                          </td>
                          <td className="py-4 px-5">
                            {t.photos && t.photos.length > 0 ? (
                              <div className="flex gap-1.5 overflow-x-auto py-0.5 max-w-[140px]">
                                {t.photos.map((p, idx) => (
                                  <div 
                                    key={idx}
                                    onClick={() => setLightboxPhoto(p)}
                                    className="w-8 h-8 rounded border border-gray-200 overflow-hidden shrink-0 cursor-zoom-in hover:scale-105 transition"
                                  >
                                    <img 
                                      src={p} 
                                      alt="Lampiran" 
                                      className="w-full h-full object-cover" 
                                      referrerPolicy="no-referrer"
                                    />
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-gray-300 font-mono text-[10px] italic">Tanpa Foto</span>
                            )}
                          </td>
                          {!isReadOnly && (
                            <td className="py-4 px-5 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => handleEditClick(t)}
                                  className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition"
                                  title="Edit Transaksi"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteTransaction(t.id)}
                                  className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition"
                                  title="Hapus Transaksi"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Interactive Transaction Form Modal */}
      {isTransModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-rose-500 to-pink-500 text-white p-5 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-tight">
                {editingTransId ? "Edit Transaksi Kas ✏️" : "Tambah Transaksi Kas Baru 💰"}
              </h3>
              <button 
                onClick={resetTransForm}
                className="text-white hover:bg-white/10 p-1.5 rounded-full transition"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveTransaction} className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Type Switcher */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Tipe Transaksi</label>
                <div className="grid grid-cols-2 gap-2 bg-gray-50 p-1 rounded-xl border">
                  <button
                    type="button"
                    onClick={() => {
                      setTransType("pemasukan");
                      setTransCategory("Sponsor/Keluarga");
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition ${
                      transType === "pemasukan"
                        ? "bg-emerald-500 text-white shadow-xs"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    📈 Pemasukan (Cash In)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTransType("pengeluaran");
                      setTransCategory("Catering");
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition ${
                      transType === "pengeluaran"
                        ? "bg-rose-500 text-white shadow-xs"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    📉 Pengeluaran (Cash Out)
                  </button>
                </div>
              </div>

              {/* Grid 2 Column */}
              <div className="grid grid-cols-2 gap-3">
                {/* Category Dropdown */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Kategori</label>
                  <select
                    value={transCategory}
                    onChange={(e) => setTransCategory(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:border-rose-400 focus:outline-none bg-white font-medium"
                  >
                    {transType === "pemasukan" ? (
                      <>
                        <option value="Sponsor">Sponsor</option>
                        <option value="Keluarga">Keluarga</option>
                        <option value="Amplop/Hadiah">Amplop/Hadiah</option>
                        <option value="Tabungan Pribadi">Tabungan Pribadi</option>
                        <option value="Lainnya">Lainnya</option>
                      </>
                    ) : (
                      <>
                        <option value="Catering">Catering</option>
                        <option value="Dekorasi">Dekorasi</option>
                        <option value="MUA">MUA</option>
                        <option value="Busana">Busana</option>
                        <option value="Entertainment">Entertainment</option>
                        <option value="Souvenir">Souvenir</option>
                        <option value="Dokumentasi">Dokumentasi</option>
                        <option value="Lainnya">Lainnya</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Trans Date */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Tanggal</label>
                  <input
                    type="date"
                    required
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-medium font-mono"
                    value={transDate}
                    onChange={(e) => setTransDate(e.target.value)}
                  />
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Jumlah Transaksi (Rp)</label>
                <div className="relative">
                  <input
                    type="number"
                    required
                    placeholder="Contoh: 15000000"
                    className="w-full border border-gray-200 rounded-lg pl-8 pr-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-bold font-mono text-gray-800"
                    value={transAmount}
                    onChange={(e) => setTransAmount(e.target.value)}
                  />
                  <span className="absolute left-3 top-2 text-xs font-bold text-gray-400 font-mono">Rp</span>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Deskripsi Transaksi</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pembayaran DP Vendor Catering Pandan Sari"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                  value={transDesc}
                  onChange={(e) => setTransDesc(e.target.value)}
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Catatan Tambahan (Opsional)</label>
                <textarea
                  placeholder="Masukkan rincian transfer bank, kwitansi nomor, atau info tambahan..."
                  rows={2}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:border-rose-400 focus:outline-none resize-none"
                  value={transNotes}
                  onChange={(e) => setTransNotes(e.target.value)}
                />
              </div>

              {/* Multi Image Upload UI */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
                  Lampiran Foto Bukti Transaksi
                </label>
                
                {/* Drag-n-drop simulated container */}
                <div className="relative border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-rose-300 hover:bg-rose-50/10 transition cursor-pointer">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  
                  {isResizing ? (
                    <div className="flex flex-col items-center justify-center gap-1.5 py-1">
                      <div className="w-5 h-5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
                      <span className="text-[10px] font-bold text-rose-500">Meresize & Mengompres Gambar...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1">
                      <Camera className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="text-[11px] text-gray-600 font-bold">Pilih atau Seret Foto ke Sini</p>
                        <p className="text-[9px] text-gray-400 mt-0.5">Bisa upload lebih dari 1 foto. Gambar otomatis dikompres aman.</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Attached Photo Gallery */}
                {transPhotos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mt-3">
                    {transPhotos.map((p, idx) => (
                      <div key={idx} className="relative w-full aspect-square rounded-lg border overflow-hidden shadow-xs group">
                        <img 
                          src={p} 
                          alt="Thumbnail" 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                        {/* Remove button */}
                        <button
                          type="button"
                          onClick={() => setTransPhotos((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute right-1 top-1 bg-black/70 text-white p-1 rounded-full hover:bg-red-600 transition"
                          title="Hapus Foto"
                        >
                          <XIcon className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 justify-end pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={resetTransForm}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isResizing}
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-500 hover:bg-rose-600 rounded-lg transition shadow-sm flex items-center gap-1"
                >
                  {editingTransId ? "Simpan Perubahan 💾" : "Simpan Transaksi Kas ➕"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Photo Preview Modal */}
      {lightboxPhoto && (
        <div 
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4 animate-fadeIn cursor-zoom-out"
        >
          <div className="relative max-w-4xl max-h-[85vh] overflow-hidden rounded-lg shadow-2xl">
            <img 
              src={lightboxPhoto} 
              alt="Pratinjau Foto Lampiran" 
              className="max-w-full max-h-[85vh] object-contain" 
              referrerPolicy="no-referrer"
            />
            {/* Close Button */}
            <button
              onClick={() => setLightboxPhoto(null)}
              className="absolute top-3 right-3 bg-black/60 text-white p-2 rounded-full hover:bg-black/90 transition"
              title="Tutup"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Payment Entry Dialog */}
      {selectedItemForPayment && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl animate-scaleUp">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Dokumentasi Pembayaran</h3>
            <p className="text-sm text-gray-500 mb-4">
              Catat cicilan atau pembayaran parsial untuk item <span className="font-semibold text-rose-500">{selectedItemForPayment.itemName}</span>.
            </p>

            <form onSubmit={handleAddPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Jumlah Pembayaran (Rp)</label>
                <input
                  type="number"
                  required
                  placeholder="Contoh: 5000000"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Keterangan / Deskripsi</label>
                <input
                  type="text"
                  placeholder="Contoh: Pembayaran Cicilan 1 / DP 50%"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                  value={paymentDesc}
                  onChange={e => setPaymentDesc(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Tanggal Transaksi</label>
                <input
                  type="date"
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                  value={paymentDate}
                  onChange={e => setPaymentDate(e.target.value)}
                />
              </div>

              {/* Receipt File Upload UI (supports manual click & drag simulation) */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Unggah Kuitansi / Tanda Terima</label>
                <div 
                  className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center cursor-pointer hover:border-rose-300 hover:bg-rose-50/20 transition"
                  onClick={simulateReceiptUpload}
                >
                  {receiptSimulated ? (
                    <div className="flex items-center justify-center gap-2 text-emerald-600">
                      <FileText className="w-5 h-5" />
                      <span className="text-xs font-medium">Kuitansi_Simulated.jpg Terunggah!</span>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs text-gray-600 font-medium">Klik untuk simulasikan unggah kuitansi</p>
                      <p className="text-[10px] text-gray-400 mt-1">Sistem arsip tanda terima aman terenkripsi</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedItemForPayment(null);
                    setReceiptSimulated(null);
                  }}
                  className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm text-white bg-rose-500 hover:bg-rose-600 rounded-lg transition font-medium"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
