import React, { useState, useEffect } from "react";
import { 
  Heart, 
  Calendar, 
  Clock, 
  MapPin, 
  Shirt, 
  PackageCheck, 
  Users, 
  ListOrdered, 
  DollarSign, 
  Plus, 
  Pencil, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Share2, 
  Sparkles, 
  Gift, 
  Search, 
  X, 
  MessageCircle, 
  ChevronRight,
  TrendingUp,
  Award
} from "lucide-react";
import { 
  LamaranData, 
  LamaranHantaran, 
  LamaranGuest, 
  LamaranRundown, 
  LamaranBudget 
} from "../types";
import { jsPDF } from "jspdf";

interface LamaranPreparationProps {
  lamaranData: LamaranData;
  onUpdateLamaranData: (data: LamaranData) => void;
  permission?: "none" | "view" | "edit";
  weddingNames?: { ownerName: string; partnerName: string };
}

const HANTARAN_CATEGORIES = [
  "Kotak Seserahan",
  "Pakaian & Kain",
  "Perhiasan & Cincin",
  "Perlengkapan Ibadah",
  "Kosmetik & Skincare",
  "Makanan & Makanan Tradisional",
  "Lainnya"
] as const;

export default function LamaranPreparation({
  lamaranData,
  onUpdateLamaranData,
  permission = "edit",
  weddingNames = { ownerName: "Mempelai Pria", partnerName: "Mempelai Wanita" }
}: LamaranPreparationProps) {
  const isReadOnly = permission === "view";

  // Sub-tab navigation
  const [activeSubTab, setActiveSubTab] = useState<"hantaran" | "guests" | "rundown" | "budget">("hantaran");

  // Countdown timer state
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false });

  // Modal states
  const [isEditHeaderOpen, setIsEditHeaderOpen] = useState(false);
  const [headerForm, setHeaderForm] = useState({
    eventDate: lamaranData.eventDate || "2026-12-20",
    eventTime: lamaranData.eventTime || "10:00",
    location: lamaranData.location || "Kediaman Mempelai Wanita",
    dressCode: lamaranData.dressCode || "Batik & Kebaya",
    budgetTotal: lamaranData.budgetTotal || 20000000,
    notes: lamaranData.notes || ""
  });

  // Modal Hantaran
  const [isHantaranModalOpen, setIsHantaranModalOpen] = useState(false);
  const [editingHantaranId, setEditingHantaranId] = useState<string | null>(null);
  const [hantaranForm, setHantaranForm] = useState<Partial<LamaranHantaran>>({
    itemName: "",
    fromRole: "Pria",
    category: "Kotak Seserahan",
    estimatedCost: 0,
    actualCost: 0,
    status: "Rencana",
    boxNumber: "",
    notes: ""
  });
  const [hantaranFilterRole, setHantaranFilterRole] = useState<"semua" | "Pria" | "Wanita">("semua");
  const [hantaranSearch, setHantaranSearch] = useState("");

  // Modal Guest
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [editingGuestId, setEditingGuestId] = useState<string | null>(null);
  const [guestForm, setGuestForm] = useState<Partial<LamaranGuest>>({
    name: "",
    side: "Keluarga Pria",
    contact: "",
    count: 1,
    confirmed: true,
    notes: ""
  });
  const [guestFilterSide, setGuestFilterSide] = useState<"semua" | "Keluarga Pria" | "Keluarga Wanita" | "Tamu Khusus">("semua");

  // Modal Rundown
  const [isRundownModalOpen, setIsRundownModalOpen] = useState(false);
  const [editingRundownId, setEditingRundownId] = useState<string | null>(null);
  const [rundownForm, setRundownForm] = useState<Partial<LamaranRundown>>({
    time: "09:00",
    activity: "",
    personInCharge: "",
    notes: ""
  });

  // Modal Budget
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetForm, setBudgetForm] = useState<Partial<LamaranBudget>>({
    itemName: "",
    category: "Decor & Backdrop",
    allocated: 0,
    actual: 0,
    status: "Rencana",
    notes: ""
  });

  // Live Countdown logic
  useEffect(() => {
    const targetStr = lamaranData.eventDate ? `${lamaranData.eventDate}T${lamaranData.eventTime || "10:00"}:00` : "2026-12-20T10:00:00";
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
  }, [lamaranData.eventDate, lamaranData.eventTime]);

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(num || 0);
  };

  // Update Main Header / Info Lamaran
  const handleSaveHeader = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateLamaranData({
      ...lamaranData,
      eventDate: headerForm.eventDate,
      eventTime: headerForm.eventTime,
      location: headerForm.location,
      dressCode: headerForm.dressCode,
      budgetTotal: Number(headerForm.budgetTotal) || 0,
      notes: headerForm.notes
    });
    setIsEditHeaderOpen(false);
  };

  // CRUD Hantaran
  const handleSaveHantaran = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hantaranForm.itemName) return;

    let updated = [...(lamaranData.hantaranList || [])];
    if (editingHantaranId) {
      updated = updated.map(h => h.id === editingHantaranId ? { ...h, ...hantaranForm } as LamaranHantaran : h);
    } else {
      const newItem: LamaranHantaran = {
        id: "h_" + Date.now(),
        itemName: hantaranForm.itemName || "",
        fromRole: hantaranForm.fromRole || "Pria",
        category: (hantaranForm.category as any) || "Kotak Seserahan",
        estimatedCost: Number(hantaranForm.estimatedCost) || 0,
        actualCost: Number(hantaranForm.actualCost) || 0,
        status: hantaranForm.status || "Rencana",
        boxNumber: hantaranForm.boxNumber || "",
        notes: hantaranForm.notes || ""
      };
      updated.push(newItem);
    }

    onUpdateLamaranData({ ...lamaranData, hantaranList: updated });
    setIsHantaranModalOpen(false);
    setEditingHantaranId(null);
  };

  const handleDeleteHantaran = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus barang hantaran ini?")) {
      const updated = (lamaranData.hantaranList || []).filter(h => h.id !== id);
      onUpdateLamaranData({ ...lamaranData, hantaranList: updated });
    }
  };

  // CRUD Guests
  const handleSaveGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.name) return;

    let updated = [...(lamaranData.guestList || [])];
    if (editingGuestId) {
      updated = updated.map(g => g.id === editingGuestId ? { ...g, ...guestForm } as LamaranGuest : g);
    } else {
      const newItem: LamaranGuest = {
        id: "lg_" + Date.now(),
        name: guestForm.name || "",
        side: guestForm.side || "Keluarga Pria",
        contact: guestForm.contact || "",
        count: Number(guestForm.count) || 1,
        confirmed: guestForm.confirmed ?? true,
        notes: guestForm.notes || ""
      };
      updated.push(newItem);
    }

    onUpdateLamaranData({ ...lamaranData, guestList: updated });
    setIsGuestModalOpen(false);
    setEditingGuestId(null);
  };

  const handleDeleteGuest = (id: string) => {
    if (confirm("Hapus tamu dari daftar lamaran?")) {
      const updated = (lamaranData.guestList || []).filter(g => g.id !== id);
      onUpdateLamaranData({ ...lamaranData, guestList: updated });
    }
  };

  // CRUD Rundown
  const handleSaveRundown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rundownForm.activity) return;

    let updated = [...(lamaranData.rundownList || [])];
    if (editingRundownId) {
      updated = updated.map(r => r.id === editingRundownId ? { ...r, ...rundownForm } as LamaranRundown : r);
    } else {
      const newItem: LamaranRundown = {
        id: "r_" + Date.now(),
        time: rundownForm.time || "09:00",
        activity: rundownForm.activity || "",
        personInCharge: rundownForm.personInCharge || "",
        notes: rundownForm.notes || ""
      };
      updated.push(newItem);
    }

    // Sort rundown by time ascending
    updated.sort((a, b) => a.time.localeCompare(b.time));

    onUpdateLamaranData({ ...lamaranData, rundownList: updated });
    setIsRundownModalOpen(false);
    setEditingRundownId(null);
  };

  const handleDeleteRundown = (id: string) => {
    if (confirm("Hapus sesi rundown ini?")) {
      const updated = (lamaranData.rundownList || []).filter(r => r.id !== id);
      onUpdateLamaranData({ ...lamaranData, rundownList: updated });
    }
  };

  // CRUD Budget
  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetForm.itemName) return;

    let updated = [...(lamaranData.budgetList || [])];
    if (editingBudgetId) {
      updated = updated.map(b => b.id === editingBudgetId ? { ...b, ...budgetForm } as LamaranBudget : b);
    } else {
      const newItem: LamaranBudget = {
        id: "lb_" + Date.now(),
        itemName: budgetForm.itemName || "",
        category: budgetForm.category || "Umum",
        allocated: Number(budgetForm.allocated) || 0,
        actual: Number(budgetForm.actual) || 0,
        status: budgetForm.status || "Rencana",
        notes: budgetForm.notes || ""
      };
      updated.push(newItem);
    }

    onUpdateLamaranData({ ...lamaranData, budgetList: updated });
    setIsBudgetModalOpen(false);
    setEditingBudgetId(null);
  };

  const handleDeleteBudget = (id: string) => {
    if (confirm("Hapus item anggaran lamaran ini?")) {
      const updated = (lamaranData.budgetList || []).filter(b => b.id !== id);
      onUpdateLamaranData({ ...lamaranData, budgetList: updated });
    }
  };

  // Export PDF Lembar Kerja Lamaran
  const handleExportPDF = () => {
    const doc = new jsPDF();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(217, 107, 133); // Rose accent
    doc.text("PERENCANAAN & DOKUMEN ACARA LAMARAN", 14, 20);

    doc.setFontSize(11);
    doc.setTextColor(60, 60, 60);
    doc.setFont("helvetica", "normal");
    doc.text(`Pasangan: ${weddingNames.ownerName} & ${weddingNames.partnerName}`, 14, 28);
    doc.text(`Tanggal & Waktu: ${lamaranData.eventDate || "-"} | Jam ${lamaranData.eventTime || "-"} WIB`, 14, 34);
    doc.text(`Lokasi: ${lamaranData.location || "-"}`, 14, 40);
    doc.text(`Dresscode: ${lamaranData.dressCode || "-"}`, 14, 46);

    let y = 56;

    // 1. Hantaran Summary
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(217, 107, 133);
    doc.text("1. DAFTAR SESERAHAN & HANTARAN", 14, y);
    y += 8;

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text("Nama Barang", 14, y);
    doc.text("Dari", 80, y);
    doc.text("Nomor Kotak", 110, y);
    doc.text("Biaya Real", 145, y);
    doc.text("Status", 180, y);
    y += 4;
    doc.setDrawColor(200, 200, 200);
    doc.line(14, y, 196, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    (lamaranData.hantaranList || []).forEach((h) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.text(h.itemName.substring(0, 35), 14, y);
      doc.text(h.fromRole, 80, y);
      doc.text(h.boxNumber || "-", 110, y);
      doc.text(formatRupiah(h.actualCost || h.estimatedCost), 145, y);
      doc.text(h.status, 180, y);
      y += 6;
    });

    y += 8;
    if (y > 250) { doc.addPage(); y = 20; }

    // 2. Rundown Summary
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(217, 107, 133);
    doc.text("2. RUNDOWN ACARA LAMARAN", 14, y);
    y += 8;

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text("Jam", 14, y);
    doc.text("Kegiatan / Sesi", 35, y);
    doc.text("Penanggung Jawab / MC", 130, y);
    y += 4;
    doc.line(14, y, 196, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    (lamaranData.rundownList || []).forEach((r) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.text(r.time, 14, y);
      doc.text(r.activity.substring(0, 50), 35, y);
      doc.text((r.personInCharge || "-").substring(0, 30), 130, y);
      y += 6;
    });

    doc.save(`Rencana_Lamaran_${weddingNames.ownerName}_${weddingNames.partnerName}.pdf`);
  };

  // Export PDF Khusus Rundown Lamaran
  const handleExportRundownPDF = () => {
    const doc = new jsPDF();

    // Header Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(217, 107, 133); // Rose accent (#D96B85)
    doc.text("SUSUNAN ACARA LAMARAN (RUNDOWN)", 14, 20);

    // Event Info Subtitle
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.setFont("helvetica", "normal");
    doc.text(`Acara Lamaran: ${weddingNames.ownerName} & ${weddingNames.partnerName}`, 14, 28);
    doc.text(`Tanggal & Waktu: ${lamaranData.eventDate || "-"} | ${lamaranData.eventTime || "10:00"} WIB`, 14, 34);
    doc.text(`Lokasi: ${lamaranData.location || "-"}`, 14, 40);
    doc.text(`Dress Code: ${lamaranData.dressCode || "-"}`, 14, 46);

    doc.setDrawColor(217, 107, 133);
    doc.setLineWidth(0.5);
    doc.line(14, 50, 196, 50);

    let y = 58;

    // Table Header
    doc.setFillColor(253, 242, 244); // Light rose tint
    doc.rect(14, y - 5, 182, 8, "F");

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(180, 60, 90);
    doc.text("WAKTU", 16, y);
    doc.text("KEGIATAN / ACARA", 45, y);
    doc.text("PENANGGUNG JAWAB", 130, y);
    doc.text("CATATAN", 165, y);

    y += 7;
    doc.setDrawColor(220, 220, 220);
    doc.line(14, y, 196, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setTextColor(40, 40, 40);

    const rundowns = [...(lamaranData.rundownList || [])];
    rundowns.sort((a, b) => a.time.localeCompare(b.time));

    if (rundowns.length === 0) {
      doc.text("Belum ada susunan acara yang dicatat.", 14, y);
    } else {
      rundowns.forEach((item, index) => {
        if (y > 270) {
          doc.addPage();
          y = 20;

          // Repeat Header on new page
          doc.setFillColor(253, 242, 244);
          doc.rect(14, y - 5, 182, 8, "F");
          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(180, 60, 90);
          doc.text("WAKTU", 16, y);
          doc.text("KEGIATAN / ACARA", 45, y);
          doc.text("PENANGGUNG JAWAB", 130, y);
          doc.text("CATATAN", 165, y);
          y += 7;
          doc.line(14, y, 196, y);
          y += 6;
          doc.setFont("helvetica", "normal");
          doc.setTextColor(40, 40, 40);
        }

        // Alternating background
        if (index % 2 === 1) {
          doc.setFillColor(250, 250, 250);
          doc.rect(14, y - 4, 182, 8, "F");
        }

        doc.setFont("helvetica", "bold");
        doc.text(item.time, 16, y);

        doc.setFont("helvetica", "normal");
        const actLines = doc.splitTextToSize(item.activity, 80);
        doc.text(actLines, 45, y);

        const picLines = doc.splitTextToSize(item.personInCharge || "-", 32);
        doc.text(picLines, 130, y);

        const notesLines = doc.splitTextToSize(item.notes || "-", 28);
        doc.text(notesLines, 165, y);

        const maxLines = Math.max(actLines.length, picLines.length, notesLines.length, 1);
        y += maxLines * 5 + 4;

        doc.setDrawColor(240, 240, 240);
        doc.line(14, y - 2, 196, y - 2);
      });
    }

    // Footer note
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.setFont("helvetica", "italic");
    doc.text("Dokumen ini dicetak dari Aplikasi Perencana Pernikahan. Harap dikonfirmasikan kepada MC dan panitia keluarga.", 14, Math.min(y + 10, 280));

    doc.save(`Rundown_Lamaran_${weddingNames.ownerName}_${weddingNames.partnerName}.pdf`);
  };

  // WhatsApp Share invitation message generator
  const handleShareWhatsApp = (guest: LamaranGuest) => {
    const text = `Assalamu'alaikum Wr. Wb. / Salam Sejahtera,\n\nYth. ${guest.name},\n\nTanpa mengurangi rasa hormat, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir dalam Acara Lamaran & Silaturahmi Keluarga Besar:\n\n💍 *${weddingNames.ownerName} & ${weddingNames.partnerName}*\n\n📅 *Hari/Tanggal:* ${lamaranData.eventDate || "Sesuai Jadwal"}\n⏰ *Waktu:* ${lamaranData.eventTime || "10:00"} WIB\n📍 *Lokasi:* ${lamaranData.location || "Kediaman Mempelai Wanita"}\n👔 *Dresscode:* ${lamaranData.dressCode || "Batik / Kebaya"}\n\nKehadiran dan doa restu Bapak/Ibu/Saudara/i sangat berarti bagi kami.\n\nTerima kasih,\n*Keluarga Besar ${weddingNames.ownerName} & ${weddingNames.partnerName}*`;
    
    const phone = guest.contact ? guest.contact.replace(/[^0-9]/g, "") : "";
    const url = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  // Calculations
  const hantaranList = lamaranData.hantaranList || [];
  const totalHantaranPria = hantaranList.filter(h => h.fromRole === "Pria").length;
  const totalHantaranWanita = hantaranList.filter(h => h.fromRole === "Wanita").length;
  const totalCostHantaran = hantaranList.reduce((sum, h) => sum + (h.actualCost || h.estimatedCost || 0), 0);
  const completedHantaran = hantaranList.filter(h => h.status === "Selesai Siap").length;

  const guestList = lamaranData.guestList || [];
  const totalGuestCount = guestList.reduce((sum, g) => sum + (g.count || 1), 0);
  const confirmedGuests = guestList.filter(g => g.confirmed).reduce((sum, g) => sum + (g.count || 1), 0);

  const budgetList = lamaranData.budgetList || [];
  const totalBudgetLamaranAllocated = lamaranData.budgetTotal || 20000000;
  const totalBudgetLamaranActual = budgetList.reduce((sum, b) => sum + (b.actual || b.allocated || 0), 0);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner & Header */}
      <div className="bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600 text-white p-6 md:p-8 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5 text-yellow-200" />
              Modul Khusus Persiapan Lamaran & Tunangan
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Acara Lamaran {weddingNames.ownerName} & {weddingNames.partnerName}
            </h1>
            <p className="text-rose-100 text-xs md:text-sm mt-1 max-w-xl">
              Kelola daftar seserahan hantaran, tamu khusus keluarga, susunan acara (rundown), serta anggaran lamaran secara rapi dan real-time.
            </p>
          </div>

          {/* Action Header Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {!isReadOnly && (
              <button
                onClick={() => {
                  setHeaderForm({
                    eventDate: lamaranData.eventDate || "2026-12-20",
                    eventTime: lamaranData.eventTime || "10:00",
                    location: lamaranData.location || "Kediaman Mempelai Wanita",
                    dressCode: lamaranData.dressCode || "Batik & Kebaya",
                    budgetTotal: lamaranData.budgetTotal || 20000000,
                    notes: lamaranData.notes || ""
                  });
                  setIsEditHeaderOpen(true);
                }}
                className="bg-white text-rose-600 hover:bg-rose-50 font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md flex items-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Detail Acara
              </button>
            )}

            <button
              onClick={handleExportPDF}
              className="bg-rose-700/80 hover:bg-rose-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition backdrop-blur-sm flex items-center gap-1.5 border border-white/20"
            >
              <Download className="w-3.5 h-3.5" />
              Cetak Dokumen (PDF)
            </button>
          </div>
        </div>

        {/* Info Pills */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/20">
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-[10px] text-rose-200 uppercase font-semibold block">Tanggal & Waktu</span>
              <span className="text-xs font-bold">{lamaranData.eventDate || "Belum Set"} • {lamaranData.eventTime || "10:00"}</span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-white" />
            </div>
            <div className="overflow-hidden">
              <span className="text-[10px] text-rose-200 uppercase font-semibold block">Lokasi / Venue</span>
              <span className="text-xs font-bold truncate block">{lamaranData.location || "Kediaman Mempelai Wanita"}</span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
              <Shirt className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-[10px] text-rose-200 uppercase font-semibold block">Dress Code</span>
              <span className="text-xs font-bold">{lamaranData.dressCode || "Batik & Kebaya"}</span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-[10px] text-rose-200 uppercase font-semibold block">Target Budget</span>
              <span className="text-xs font-bold">{formatRupiah(lamaranData.budgetTotal || 20000000)}</span>
            </div>
          </div>
        </div>

        {/* Live Countdown Clock Banner */}
        <div className="mt-5 bg-white/15 backdrop-blur-md p-4 rounded-2xl border border-white/20 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-yellow-300 animate-pulse" />
            <span className="text-xs font-bold tracking-wide">Hitung Mundur Acara Lamaran:</span>
          </div>

          {timeLeft.isPast ? (
            <div className="bg-emerald-500/80 px-4 py-1.5 rounded-full text-xs font-bold text-white uppercase tracking-wider">
              🎉 Acara Lamaran Telah Selesai Dilaksanakan!
            </div>
          ) : (
            <div className="flex items-center gap-3 font-mono text-center">
              <div className="bg-white/20 px-3 py-1.5 rounded-xl border border-white/20 min-w-[50px]">
                <span className="text-base font-extrabold block">{timeLeft.days}</span>
                <span className="text-[9px] text-rose-100 uppercase">Hari</span>
              </div>
              <span className="text-lg font-bold">:</span>
              <div className="bg-white/20 px-3 py-1.5 rounded-xl border border-white/20 min-w-[50px]">
                <span className="text-base font-extrabold block">{timeLeft.hours}</span>
                <span className="text-[9px] text-rose-100 uppercase">Jam</span>
              </div>
              <span className="text-lg font-bold">:</span>
              <div className="bg-white/20 px-3 py-1.5 rounded-xl border border-white/20 min-w-[50px]">
                <span className="text-base font-extrabold block">{timeLeft.minutes}</span>
                <span className="text-[9px] text-rose-100 uppercase">Menit</span>
              </div>
              <span className="text-lg font-bold">:</span>
              <div className="bg-white/20 px-3 py-1.5 rounded-xl border border-white/20 min-w-[50px]">
                <span className="text-base font-extrabold block">{timeLeft.seconds}</span>
                <span className="text-[9px] text-rose-100 uppercase">Detik</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <div className="flex border border-rose-100 bg-rose-50/30 p-1.5 rounded-2xl shadow-xs gap-1.5 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab("hantaran")}
          className={`flex-1 min-w-[140px] py-3 text-xs font-bold rounded-xl transition duration-200 flex items-center justify-center gap-2 ${
            activeSubTab === "hantaran"
              ? "bg-rose-500 text-white shadow-sm"
              : "text-rose-700 hover:text-rose-900 hover:bg-rose-50"
          }`}
        >
          <Gift className="w-4 h-4" />
          Seserahan & Hantaran ({hantaranList.length})
        </button>

        <button
          onClick={() => setActiveSubTab("guests")}
          className={`flex-1 min-w-[140px] py-3 text-xs font-bold rounded-xl transition duration-200 flex items-center justify-center gap-2 ${
            activeSubTab === "guests"
              ? "bg-rose-500 text-white shadow-sm"
              : "text-rose-700 hover:text-rose-900 hover:bg-rose-50"
          }`}
        >
          <Users className="w-4 h-4" />
          Tamu Khusus ({guestList.length})
        </button>

        <button
          onClick={() => setActiveSubTab("rundown")}
          className={`flex-1 min-w-[140px] py-3 text-xs font-bold rounded-xl transition duration-200 flex items-center justify-center gap-2 ${
            activeSubTab === "rundown"
              ? "bg-rose-500 text-white shadow-sm"
              : "text-rose-700 hover:text-rose-900 hover:bg-rose-50"
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          Rundown Acara ({lamaranData.rundownList?.length || 0})
        </button>

        <button
          onClick={() => setActiveSubTab("budget")}
          className={`flex-1 min-w-[140px] py-3 text-xs font-bold rounded-xl transition duration-200 flex items-center justify-center gap-2 ${
            activeSubTab === "budget"
              ? "bg-rose-500 text-white shadow-sm"
              : "text-rose-700 hover:text-rose-900 hover:bg-rose-50"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Anggaran Lamaran
        </button>
      </div>

      {/* SUB-TAB 1: HANTARAN / SESERAHAN */}
      {activeSubTab === "hantaran" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden">
              <div className="text-[10px] uppercase font-bold text-gray-400">Total Kotak Seserahan</div>
              <div className="text-2xl font-black text-gray-800 mt-1">{hantaranList.length} Barang</div>
              <div className="text-[11px] text-rose-500 font-semibold mt-1">
                {completedHantaran} dari {hantaranList.length} selesai dihias
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden">
              <div className="text-[10px] uppercase font-bold text-gray-400">Dari Pihak Pria</div>
              <div className="text-2xl font-black text-rose-600 mt-1">{totalHantaranPria} Kotak</div>
              <div className="text-[11px] text-gray-400 mt-1">Hantaran untuk Mempelai Wanita</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden">
              <div className="text-[10px] uppercase font-bold text-gray-400">Dari Pihak Wanita</div>
              <div className="text-2xl font-black text-pink-600 mt-1">{totalHantaranWanita} Kotak</div>
              <div className="text-[11px] text-gray-400 mt-1">Balasan Seserahan untuk Pria</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden">
              <div className="text-[10px] uppercase font-bold text-gray-400">Total Biaya Seserahan</div>
              <div className="text-xl font-black text-emerald-600 mt-1">{formatRupiah(totalCostHantaran)}</div>
              <div className="text-[11px] text-gray-400 mt-1">Akumulasi estimasi & realisasi</div>
            </div>
          </div>

          {/* Action & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <div className="flex bg-rose-50 p-1 rounded-xl border border-rose-100 text-xs font-bold">
                {(["semua", "Pria", "Wanita"] as const).map((role) => (
                  <button
                    key={role}
                    onClick={() => setHantaranFilterRole(role)}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      hantaranFilterRole === role ? "bg-rose-500 text-white shadow-xs" : "text-rose-700 hover:bg-rose-100/50"
                    }`}
                  >
                    {role === "semua" ? "Semua" : `Dari ${role}`}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 md:w-60">
                <input
                  type="text"
                  placeholder="Cari barang hantaran..."
                  value={hantaranSearch}
                  onChange={(e) => setHantaranSearch(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl text-xs pl-8 pr-3 py-2 focus:border-rose-400 focus:outline-none"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              </div>
            </div>

            {!isReadOnly && (
              <button
                onClick={() => {
                  setEditingHantaranId(null);
                  setHantaranForm({
                    itemName: "",
                    fromRole: "Pria",
                    category: "Kotak Seserahan",
                    estimatedCost: 0,
                    actualCost: 0,
                    status: "Rencana",
                    boxNumber: `Kotak ${hantaranList.length + 1}`,
                    notes: ""
                  });
                  setIsHantaranModalOpen(true);
                }}
                className="bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm flex items-center gap-1.5 w-full md:w-auto justify-center"
              >
                <Plus className="w-4 h-4" />
                Tambah Barang Hantaran
              </button>
            )}
          </div>

          {/* Hantaran Grid */}
          {(() => {
            const filtered = hantaranList.filter(h => {
              const matchRole = hantaranFilterRole === "semua" || h.fromRole === hantaranFilterRole;
              const matchSearch = !hantaranSearch || h.itemName.toLowerCase().includes(hantaranSearch.toLowerCase()) || (h.notes || "").toLowerCase().includes(hantaranSearch.toLowerCase());
              return matchRole && matchSearch;
            });

            if (filtered.length === 0) {
              return (
                <div className="bg-white p-12 rounded-3xl border border-gray-100 text-center shadow-xs">
                  <Gift className="w-12 h-12 text-rose-200 mx-auto mb-3" />
                  <h3 className="text-sm font-bold text-gray-700">Belum Ada Daftar Hantaran</h3>
                  <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                    Catat perhiasan, pakaian, mukena, skincare, hingga makanan seserahan yang akan diserahkan pada acara lamaran.
                  </p>
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((item) => (
                  <div key={item.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition relative flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          item.fromRole === "Pria" ? "bg-rose-50 text-rose-600 border border-rose-100" : "bg-pink-50 text-pink-600 border border-pink-100"
                        }`}>
                          Dari {item.fromRole}
                        </span>

                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          item.status === "Selesai Siap" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                          item.status === "Sedang Dihias" ? "bg-blue-50 text-blue-600 border border-blue-100" :
                          item.status === "Dibeli" ? "bg-amber-50 text-amber-600 border border-amber-100" : "bg-gray-100 text-gray-600"
                        }`}>
                          {item.status}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-gray-800">{item.itemName}</h4>
                      <p className="text-[11px] text-gray-400 mt-0.5 font-medium">{item.category} • {item.boxNumber || "Tanpa Kotak"}</p>

                      {item.notes && (
                        <p className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl mt-3 border border-gray-100 italic">
                          "{item.notes}"
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-gray-400 block font-semibold">Biaya</span>
                        <span className="text-xs font-bold text-gray-800">
                          {formatRupiah(item.actualCost || item.estimatedCost)}
                        </span>
                      </div>

                      {!isReadOnly && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingHantaranId(item.id);
                              setHantaranForm({ ...item });
                              setIsHantaranModalOpen(true);
                            }}
                            className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteHantaran(item.id)}
                            className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* SUB-TAB 2: TAMU KHUSUS LAMARAN */}
      {activeSubTab === "guests" && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Total Rombongan Tamu</span>
              <h3 className="text-2xl font-black text-gray-800 mt-1">{totalGuestCount} Orang</h3>
              <p className="text-[11px] text-gray-400 mt-1">Total estimasi personal hadir</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Konfirmasi Hadir</span>
              <h3 className="text-2xl font-black text-emerald-600 mt-1">{confirmedGuests} Orang</h3>
              <p className="text-[11px] text-gray-400 mt-1">Siap dipersiapkan konsumsi</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Jumlah KK/Utusan</span>
              <h3 className="text-2xl font-black text-rose-600 mt-1">{guestList.length} Undangan</h3>
              <p className="text-[11px] text-gray-400 mt-1">Pimpinan rombongan / keluarga</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex bg-rose-50 p-1 rounded-xl border border-rose-100 text-xs font-bold">
              {(["semua", "Keluarga Pria", "Keluarga Wanita", "Tamu Khusus"] as const).map((side) => (
                <button
                  key={side}
                  onClick={() => setGuestFilterSide(side)}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    guestFilterSide === side ? "bg-rose-500 text-white shadow-xs" : "text-rose-700 hover:bg-rose-100/50"
                  }`}
                >
                  {side}
                </button>
              ))}
            </div>

            {!isReadOnly && (
              <button
                onClick={() => {
                  setEditingGuestId(null);
                  setGuestForm({ name: "", side: "Keluarga Pria", contact: "", count: 1, confirmed: true, notes: "" });
                  setIsGuestModalOpen(true);
                }}
                className="bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Tambah Undangan Lamaran
              </button>
            )}
          </div>

          {/* Guest Table */}
          {(() => {
            const filtered = guestList.filter(g => guestFilterSide === "semua" || g.side === guestFilterSide);

            if (filtered.length === 0) {
              return (
                <div className="bg-white p-12 rounded-3xl border border-gray-100 text-center shadow-xs">
                  <Users className="w-12 h-12 text-rose-200 mx-auto mb-3" />
                  <h3 className="text-sm font-bold text-gray-700">Belum Ada Tamu Lamaran</h3>
                  <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                    Tambahkan daftar rombongan keluarga pria, keluarga wanita, maupun penceramah / MC khusus.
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
                        <th className="py-3.5 px-5">Nama Tamu / Rombongan</th>
                        <th className="py-3.5 px-5">Sisi / Kelompok</th>
                        <th className="py-3.5 px-5 text-center">Jumlah Personel</th>
                        <th className="py-3.5 px-5 text-center">Status Kehadiran</th>
                        <th className="py-3.5 px-5">Kontak & WhatsApp</th>
                        {!isReadOnly && <th className="py-3.5 px-5 text-center">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-xs">
                      {filtered.map((g) => (
                        <tr key={g.id} className="hover:bg-gray-50/50 transition">
                          <td className="py-4 px-5">
                            <div className="font-bold text-gray-800">{g.name}</div>
                            {g.notes && <div className="text-[10px] text-gray-400 mt-0.5 italic">{g.notes}</div>}
                          </td>
                          <td className="py-4 px-5">
                            <span className="bg-rose-50 text-rose-700 border border-rose-100 font-semibold px-2 py-0.5 rounded-md text-[10px]">
                              {g.side}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-center font-bold text-gray-800 font-mono">
                            {g.count} Orang
                          </td>
                          <td className="py-4 px-5 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              g.confirmed ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-amber-50 text-amber-600 border border-amber-100"
                            }`}>
                              {g.confirmed ? "Hadir Konfirm" : "Pending"}
                            </span>
                          </td>
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-gray-600 text-[11px]">{g.contact || "-"}</span>
                              <button
                                onClick={() => handleShareWhatsApp(g)}
                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-600 p-1.5 rounded-lg transition flex items-center gap-1 text-[10px] font-bold"
                                title="Kirim Undangan WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WA
                              </button>
                            </div>
                          </td>
                          {!isReadOnly && (
                            <td className="py-4 px-5 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setEditingGuestId(g.id);
                                    setGuestForm({ ...g });
                                    setIsGuestModalOpen(true);
                                  }}
                                  className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteGuest(g.id)}
                                  className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition"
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

      {/* SUB-TAB 3: RUNDOWN ACARA */}
      {activeSubTab === "rundown" && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-800">Susunan Acara Lamaran (Rundown)</h3>
              <p className="text-xs text-gray-400 mt-0.5">Atur urutan sesi dari pembukaan, sambutan, penyematan cincin hingga penutup.</p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={handleExportRundownPDF}
                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs px-3.5 py-2.5 rounded-xl transition shadow-xs flex items-center justify-center gap-1.5 border border-rose-200 flex-1 sm:flex-initial"
                title="Cetak Susunan Acara ke PDF"
              >
                <Download className="w-3.5 h-3.5 text-rose-600" />
                Simpan PDF Rundown
              </button>

              {!isReadOnly && (
                <button
                  onClick={() => {
                    setEditingRundownId(null);
                    setRundownForm({ time: "09:00", activity: "", personInCharge: "", notes: "" });
                    setIsRundownModalOpen(true);
                  }}
                  className="bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm flex items-center justify-center gap-1.5 flex-1 sm:flex-initial"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Sesi Rundown
                </button>
              )}
            </div>
          </div>

          {/* Rundown Timeline */}
          {(() => {
            const rundowns = lamaranData.rundownList || [];

            if (rundowns.length === 0) {
              return (
                <div className="bg-white p-12 rounded-3xl border border-gray-100 text-center shadow-xs">
                  <ListOrdered className="w-12 h-12 text-rose-200 mx-auto mb-3" />
                  <h3 className="text-sm font-bold text-gray-700">Belum Ada Rundown Acara</h3>
                  <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                    Buat jadwal kegiatan lamaran agar MC dan panitia keluarga dapat mengawal acara dengan tenang.
                  </p>
                </div>
              );
            }

            return (
              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm relative">
                <div className="space-y-6 relative before:absolute before:inset-0 before:left-[85px] before:w-0.5 before:bg-rose-100">
                  {rundowns.map((r) => (
                    <div key={r.id} className="flex items-start gap-4 relative z-10 group">
                      <div className="w-16 bg-rose-500 text-white font-mono font-extrabold text-xs py-1.5 px-2 rounded-xl text-center shadow-sm shrink-0">
                        {r.time}
                      </div>

                      <div className="w-3 h-3 bg-rose-500 rounded-full mt-2 ring-4 ring-rose-100 shrink-0" />

                      <div className="flex-1 bg-gray-50 p-4 rounded-2xl border border-gray-100 group-hover:bg-rose-50/30 transition">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-gray-800">{r.activity}</h4>
                            {r.personInCharge && (
                              <p className="text-xs text-rose-600 font-semibold mt-1">
                                👤 Penanggung Jawab / MC: {r.personInCharge}
                              </p>
                            )}
                            {r.notes && (
                              <p className="text-xs text-gray-500 mt-1 italic">Catatan: {r.notes}</p>
                            )}
                          </div>

                          {!isReadOnly && (
                            <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                              <button
                                onClick={() => {
                                  setEditingRundownId(r.id);
                                  setRundownForm({ ...r });
                                  setIsRundownModalOpen(true);
                                }}
                                className="p-1 bg-white text-blue-600 hover:bg-blue-50 rounded-lg border border-gray-200"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteRundown(r.id)}
                                className="p-1 bg-white text-rose-600 hover:bg-rose-50 rounded-lg border border-gray-200"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SUB-TAB 4: ANGGARAN KHUSUS LAMARAN */}
      {activeSubTab === "budget" && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Target Plafon Budget</span>
              <h3 className="text-2xl font-black text-gray-800 mt-1">{formatRupiah(lamaranData.budgetTotal || 20000000)}</h3>
              <p className="text-[11px] text-gray-400 mt-1">Batas alokasi dana khusus lamaran</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Total Realisasi Pengeluaran</span>
              <h3 className="text-2xl font-black text-rose-600 mt-1">{formatRupiah(totalBudgetLamaranActual)}</h3>
              <p className="text-[11px] text-gray-400 mt-1">Termasuk hantaran, katering & dekorasi</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Sisa Selisih Budget</span>
              <h3 className={`text-2xl font-black mt-1 ${
                (lamaranData.budgetTotal || 20000000) - totalBudgetLamaranActual >= 0 ? "text-emerald-600" : "text-red-600"
              }`}>
                {formatRupiah((lamaranData.budgetTotal || 20000000) - totalBudgetLamaranActual)}
              </h3>
              <p className="text-[11px] text-gray-400 mt-1">Sisa dana cadangan</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-800">Rincian Anggaran Pos Lamaran</h3>
              <p className="text-xs text-gray-400 mt-0.5">Sewa backdrop, makeup, konsumsi prasmanan, sound system, & hampers.</p>
            </div>

            {!isReadOnly && (
              <button
                onClick={() => {
                  setEditingBudgetId(null);
                  setBudgetForm({ itemName: "", category: "Decor & Backdrop", allocated: 0, actual: 0, status: "Rencana", notes: "" });
                  setIsBudgetModalOpen(true);
                }}
                className="bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Tambah Pos Anggaran
              </button>
            )}
          </div>

          {/* Budget List */}
          {(() => {
            const bList = lamaranData.budgetList || [];

            if (bList.length === 0) {
              return (
                <div className="bg-white p-12 rounded-3xl border border-gray-100 text-center shadow-xs">
                  <DollarSign className="w-12 h-12 text-rose-200 mx-auto mb-3" />
                  <h3 className="text-sm font-bold text-gray-700">Belum Ada Pos Anggaran Tambahan</h3>
                  <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                    Anda dapat mencatat rincian pengeluaran khusus lamaran seperti sewa busana, fotografer, maupun katering.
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
                        <th className="py-3.5 px-5">Nama Pos / Keperluan</th>
                        <th className="py-3.5 px-5">Kategori</th>
                        <th className="py-3.5 px-5 text-right">Anggaran Rencana</th>
                        <th className="py-3.5 px-5 text-right">Realisasi Real</th>
                        <th className="py-3.5 px-5 text-center">Status</th>
                        {!isReadOnly && <th className="py-3.5 px-5 text-center">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-xs">
                      {bList.map((b) => (
                        <tr key={b.id} className="hover:bg-gray-50/50 transition">
                          <td className="py-4 px-5 font-bold text-gray-800">{b.itemName}</td>
                          <td className="py-4 px-5">
                            <span className="bg-gray-100 text-gray-600 font-semibold px-2 py-0.5 rounded text-[10px]">
                              {b.category}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right font-mono text-gray-600">{formatRupiah(b.allocated)}</td>
                          <td className="py-4 px-5 text-right font-mono font-bold text-gray-800">{formatRupiah(b.actual)}</td>
                          <td className="py-4 px-5 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              b.status === "Lunas" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
                              b.status === "DP" ? "bg-amber-50 text-amber-600 border border-amber-100" : "bg-gray-100 text-gray-600"
                            }`}>
                              {b.status}
                            </span>
                          </td>
                          {!isReadOnly && (
                            <td className="py-4 px-5 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setEditingBudgetId(b.id);
                                    setBudgetForm({ ...b });
                                    setIsBudgetModalOpen(true);
                                  }}
                                  className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteBudget(b.id)}
                                  className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition"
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

      {/* MODAL EDIT HEADER LAMARAN */}
      {isEditHeaderOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-gray-100 animate-fadeIn">
            <div className="bg-rose-500 text-white p-5 flex items-center justify-between">
              <h3 className="text-sm font-bold">Edit Detail Acara Lamaran 💍</h3>
              <button onClick={() => setIsEditHeaderOpen(false)} className="text-white hover:bg-white/10 p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHeader} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Tanggal Lamaran</label>
                  <input
                    type="date"
                    required
                    value={headerForm.eventDate}
                    onChange={(e) => setHeaderForm({ ...headerForm, eventDate: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Jam Acara</label>
                  <input
                    type="time"
                    required
                    value={headerForm.eventTime}
                    onChange={(e) => setHeaderForm({ ...headerForm, eventTime: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Lokasi / Venue Lamaran</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kediaman Mempelai Wanita - Jakarta South"
                  value={headerForm.location}
                  onChange={(e) => setHeaderForm({ ...headerForm, location: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Dress Code</label>
                <input
                  type="text"
                  placeholder="Contoh: Batik Modern & Kebaya Nude Gold"
                  value={headerForm.dressCode}
                  onChange={(e) => setHeaderForm({ ...headerForm, dressCode: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Target Plafon Budget (Rp)</label>
                <input
                  type="number"
                  required
                  value={headerForm.budgetTotal}
                  onChange={(e) => setHeaderForm({ ...headerForm, budgetTotal: Number(e.target.value) })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-bold font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Catatan Tambahan</label>
                <textarea
                  rows={2}
                  placeholder="Catatan rombongan, parkir, dsb."
                  value={headerForm.notes}
                  onChange={(e) => setHeaderForm({ ...headerForm, notes: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsEditHeaderOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-500 rounded-xl"
                >
                  Simpan Detail
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL HANTARAN */}
      {isHantaranModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-gray-100 animate-fadeIn">
            <div className="bg-rose-500 text-white p-5 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingHantaranId ? "Edit Barang Hantaran" : "Tambah Barang Hantaran / Seserahan"}
              </h3>
              <button onClick={() => setIsHantaranModalOpen(false)} className="text-white hover:bg-white/10 p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHantaran} className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Nama Barang Hantaran</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Perhiasan Cincin Lamaran Sepasang"
                  value={hantaranForm.itemName}
                  onChange={(e) => setHantaranForm({ ...hantaranForm, itemName: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Pihak Pemberi</label>
                  <select
                    value={hantaranForm.fromRole}
                    onChange={(e) => setHantaranForm({ ...hantaranForm, fromRole: e.target.value as any })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none bg-white font-medium"
                  >
                    <option value="Pria">Dari Pria ke Wanita</option>
                    <option value="Wanita">Dari Wanita ke Pria (Balasan)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Kategori</label>
                  <select
                    value={hantaranForm.category}
                    onChange={(e) => setHantaranForm({ ...hantaranForm, category: e.target.value as any })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none bg-white font-medium"
                  >
                    {HANTARAN_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Nomor / Label Kotak</label>
                  <input
                    type="text"
                    placeholder="Contoh: Kotak 1"
                    value={hantaranForm.boxNumber}
                    onChange={(e) => setHantaranForm({ ...hantaranForm, boxNumber: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Status Pengerjaan</label>
                  <select
                    value={hantaranForm.status}
                    onChange={(e) => setHantaranForm({ ...hantaranForm, status: e.target.value as any })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none bg-white font-medium"
                  >
                    <option value="Rencana">Rencana</option>
                    <option value="Dibeli">Sudah Dibeli</option>
                    <option value="Sedang Dihias">Sedang Dihias</option>
                    <option value="Selesai Siap">Selesai Siap</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Estimasi / Realisasi Biaya (Rp)</label>
                <input
                  type="number"
                  value={hantaranForm.actualCost || hantaranForm.estimatedCost}
                  onChange={(e) => setHantaranForm({ ...hantaranForm, actualCost: Number(e.target.value) })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-bold font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Catatan Tambahan</label>
                <textarea
                  rows={2}
                  placeholder="Ukuran, spesifikasi, warna hiasan..."
                  value={hantaranForm.notes}
                  onChange={(e) => setHantaranForm({ ...hantaranForm, notes: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsHantaranModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-500 rounded-xl"
                >
                  Simpan Barang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GUEST */}
      {isGuestModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-gray-100 animate-fadeIn">
            <div className="bg-rose-500 text-white p-5 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingGuestId ? "Edit Undangan Tamu Lamaran" : "Tambah Undangan Tamu Lamaran"}
              </h3>
              <button onClick={() => setIsGuestModalOpen(false)} className="text-white hover:bg-white/10 p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGuest} className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Nama Utusan / Pimpinan Rombongan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bpk. H. Broto & Rombongan"
                  value={guestForm.name}
                  onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Sisi Kelompok</label>
                  <select
                    value={guestForm.side}
                    onChange={(e) => setGuestForm({ ...guestForm, side: e.target.value as any })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none bg-white font-medium"
                  >
                    <option value="Keluarga Pria">Keluarga Pria</option>
                    <option value="Keluarga Wanita">Keluarga Wanita</option>
                    <option value="Tamu Khusus">Tamu Khusus / MC / Doa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Jumlah Personel</label>
                  <input
                    type="number"
                    min={1}
                    value={guestForm.count}
                    onChange={(e) => setGuestForm({ ...guestForm, count: Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-bold font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Nomor WhatsApp / Kontak</label>
                <input
                  type="text"
                  placeholder="Contoh: 081234567890"
                  value={guestForm.contact}
                  onChange={(e) => setGuestForm({ ...guestForm, contact: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Status Konfirmasi Kehadiran</label>
                <div className="flex gap-4 items-center mt-1">
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 cursor-pointer">
                    <input
                      type="radio"
                      name="confirmed"
                      checked={guestForm.confirmed === true}
                      onChange={() => setGuestForm({ ...guestForm, confirmed: true })}
                      className="accent-rose-500"
                    />
                    Hadir Konfirmasi
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 cursor-pointer">
                    <input
                      type="radio"
                      name="confirmed"
                      checked={guestForm.confirmed === false}
                      onChange={() => setGuestForm({ ...guestForm, confirmed: false })}
                      className="accent-rose-500"
                    />
                    Pending
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Catatan Tambahan</label>
                <textarea
                  rows={2}
                  placeholder="Keterangan kendaraan, peranan dalam sambutan..."
                  value={guestForm.notes}
                  onChange={(e) => setGuestForm({ ...guestForm, notes: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsGuestModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-500 rounded-xl"
                >
                  Simpan Undangan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RUNDOWN */}
      {isRundownModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-gray-100 animate-fadeIn">
            <div className="bg-rose-500 text-white p-5 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingRundownId ? "Edit Sesi Rundown" : "Tambah Sesi Rundown Lamaran"}
              </h3>
              <button onClick={() => setIsRundownModalOpen(false)} className="text-white hover:bg-white/10 p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRundown} className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Waktu Sesi (WIB)</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 10:15"
                  value={rundownForm.time}
                  onChange={(e) => setRundownForm({ ...rundownForm, time: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Nama Sesi / Kegiatan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Sambutan Pihak Pria & Penyerahan Pinangan"
                  value={rundownForm.activity}
                  onChange={(e) => setRundownForm({ ...rundownForm, activity: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Penanggung Jawab / Juru Bicara</label>
                <input
                  type="text"
                  placeholder="Contoh: Bpk. H. Broto (Pihak Pria)"
                  value={rundownForm.personInCharge}
                  onChange={(e) => setRundownForm({ ...rundownForm, personInCharge: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Catatan Tambahan</label>
                <textarea
                  rows={2}
                  placeholder="Perlengkapan mikrofon, aba-aba foto..."
                  value={rundownForm.notes}
                  onChange={(e) => setRundownForm({ ...rundownForm, notes: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsRundownModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-500 rounded-xl"
                >
                  Simpan Sesi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BUDGET */}
      {isBudgetModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-gray-100 animate-fadeIn">
            <div className="bg-rose-500 text-white p-5 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingBudgetId ? "Edit Pos Anggaran" : "Tambah Pos Anggaran Lamaran"}
              </h3>
              <button onClick={() => setIsBudgetModalOpen(false)} className="text-white hover:bg-white/10 p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Nama Pos Keperluan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Sewa Backdrop Dekorasi Lamaran Minimalis"
                  value={budgetForm.itemName}
                  onChange={(e) => setBudgetForm({ ...budgetForm, itemName: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Kategori Pos</label>
                <input
                  type="text"
                  placeholder="Contoh: Dekorasi / Catering / Rias / Fotografer"
                  value={budgetForm.category}
                  onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Estimasi Anggaran (Rp)</label>
                  <input
                    type="number"
                    value={budgetForm.allocated}
                    onChange={(e) => setBudgetForm({ ...budgetForm, allocated: Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-bold font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Realisasi Bayar (Rp)</label>
                  <input
                    type="number"
                    value={budgetForm.actual}
                    onChange={(e) => setBudgetForm({ ...budgetForm, actual: Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none font-bold font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Status Pembayaran</label>
                <select
                  value={budgetForm.status}
                  onChange={(e) => setBudgetForm({ ...budgetForm, status: e.target.value as any })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:border-rose-400 focus:outline-none bg-white font-medium"
                >
                  <option value="Rencana">Rencana</option>
                  <option value="DP">DP Terbayar</option>
                  <option value="Lunas">Lunas Selesai</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsBudgetModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-500 rounded-xl"
                >
                  Simpan Pos
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
