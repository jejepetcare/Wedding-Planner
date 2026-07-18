import React, { useState } from "react";
import { 
  Briefcase, 
  Plus, 
  Trash2, 
  Star, 
  Calendar, 
  CheckCircle, 
  AlertTriangle, 
  UserPlus, 
  FileText, 
  ArrowRightLeft,
  X,
  Phone,
  DollarSign,
  Video,
  ExternalLink,
  Smartphone,
  Upload,
  Eye,
  Edit,
  Clock,
  MapPin,
  Search,
  SlidersHorizontal
} from "lucide-react";
import { Vendor, Installment, Payment, VendorMeeting } from "../types";

interface VendorComparisonProps {
  vendors: Vendor[];
  onUpdateVendors: (vendors: Vendor[]) => void;
  onSyncToGoogleCalendar: (title: string, date: string, description: string) => Promise<boolean>;
  isCalendarAuthenticated: boolean;
  onAuthenticateCalendar: () => void;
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

export default function VendorComparison({
  vendors,
  onUpdateVendors,
  onSyncToGoogleCalendar,
  isCalendarAuthenticated,
  onAuthenticateCalendar
}: VendorComparisonProps) {
  // Vendor Form state
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [category, setCategory] = useState<string>("Catering");
  const [contactPerson, setContactPerson] = useState(""); // CP narahubung
  const [contact, setContact] = useState("");
  const [price, setPrice] = useState("");
  const [rating, setRating] = useState("5");
  const [benefits, setBenefits] = useState("");
  const [cons, setCons] = useState(""); // Kekurangan vendor
  const [photoUrl, setPhotoUrl] = useState(""); // Flyer / Instagram screenshot URL
  const [photoUrls, setPhotoUrls] = useState<string[]>([]); // Multiple files/URLs
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null); // Lightbox preview modal
  const [notes, setNotes] = useState("");

  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    const vendorCats = vendors.map(v => v.category);
    const uniqueVendorCats = Array.from(new Set(vendorCats)).filter(cat => !CATEGORIES.includes(cat));
    return uniqueVendorCats;
  });
  const [newCustomCategoryInput, setNewCustomCategoryInput] = useState("");
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);

  // Comparison State
  const [selectedForComparison, setSelectedForComparison] = useState<string[]>([]);

  // Detailed Modal State
  const [activeVendorDetails, setActiveVendorDetails] = useState<Vendor | null>(null);

  // Search, Category filter, and Sorting state
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");

  // Filtering and sorting logic
  const filteredAndSortedVendors = React.useMemo(() => {
    let result = [...vendors];

    // 1. Text Search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(v => 
        v.name.toLowerCase().includes(query) ||
        v.category.toLowerCase().includes(query) ||
        (v.specialization && v.specialization.toLowerCase().includes(query)) ||
        (v.contactPerson && v.contactPerson.toLowerCase().includes(query)) ||
        (v.contact && v.contact.toLowerCase().includes(query)) ||
        (v.notes && v.notes.toLowerCase().includes(query))
      );
    }

    // 2. Category Filter
    if (categoryFilter !== "all") {
      result = result.filter(v => v.category === categoryFilter);
    }

    // 3. Sorting
    if (sortBy === "category-asc") {
      result.sort((a, b) => a.category.localeCompare(b.category));
    } else if (sortBy === "name-asc") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "price-asc") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating-desc") {
      result.sort((a, b) => (b.rating || 5) - (a.rating || 5));
    }

    return result;
  }, [vendors, searchQuery, categoryFilter, sortBy]);

  // New Installment Schedule Form State
  const [instAmount, setInstAmount] = useState("");
  const [instDueDate, setInstDueDate] = useState("");
  const [instDesc, setInstDesc] = useState("");
  const [detailPhotoInput, setDetailPhotoInput] = useState("");

  // Sync state indication
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Vendor Editing State
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editName, setEditName] = useState("");
  const [editSpecialization, setEditSpecialization] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editContactPerson, setEditContactPerson] = useState("");
  const [editContact, setEditContact] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editRating, setEditRating] = useState("5");
  const [editBenefits, setEditBenefits] = useState("");
  const [editCons, setEditCons] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editPhotoUrl, setEditPhotoUrl] = useState("");
  const [editPhotoUrls, setEditPhotoUrls] = useState<string[]>([]);
  const [showEditNewCategory, setShowEditNewCategory] = useState(false);
  const [editNewCustomCategoryInput, setEditNewCustomCategoryInput] = useState("");

  // Installment adding & editing state
  const [isAddingInstallment, setIsAddingInstallment] = useState(false);
  const [editingInstallmentId, setEditingInstallmentId] = useState<string | null>(null);
  const [editInstAmount, setEditInstAmount] = useState("");
  const [editInstDueDate, setEditInstDueDate] = useState("");
  const [editInstDesc, setEditInstDesc] = useState("");
  const [editInstStatus, setEditInstStatus] = useState<Installment["status"]>("Belum Bayar");

  // Meeting adding & editing state
  const [isAddingMeeting, setIsAddingMeeting] = useState(false);
  const [meetTitle, setMeetTitle] = useState("");
  const [meetDate, setMeetDate] = useState("");
  const [meetTime, setMeetTime] = useState("");
  const [meetLocation, setMeetLocation] = useState("");
  const [meetDesc, setMeetDesc] = useState("");

  const [editingMeetingId, setEditingMeetingId] = useState<string | null>(null);
  const [editMeetTitle, setEditMeetTitle] = useState("");
  const [editMeetDate, setEditMeetDate] = useState("");
  const [editMeetTime, setEditMeetTime] = useState("");
  const [editMeetLocation, setEditMeetLocation] = useState("");
  const [editMeetDesc, setEditMeetDesc] = useState("");

  const startEditingVendor = (vendor: Vendor, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingVendor(vendor);
    setEditName(vendor.name);
    setEditSpecialization(vendor.specialization || "");
    setEditCategory(vendor.category);
    setEditContactPerson(vendor.contactPerson || "");
    setEditContact(vendor.contact);
    setEditPrice(vendor.price.toString());
    setEditRating((vendor.rating || 5).toString());
    setEditBenefits(vendor.benefits || "");
    setEditCons(vendor.cons || "");
    setEditNotes(vendor.notes || "");
    setEditPhotoUrl("");
    setEditPhotoUrls(vendor.photoUrls || (vendor.photoUrl ? [vendor.photoUrl] : []));
    setShowEditNewCategory(false);
    setEditNewCustomCategoryInput("");
  };

  const handleSaveEditVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVendor || !editName.trim() || !editPrice) return;

    let finalCategory = editCategory;
    if (showEditNewCategory) {
      const trimmedCustom = editNewCustomCategoryInput.trim();
      if (!trimmedCustom) {
        alert("Silakan masukkan nama kategori baru.");
        return;
      }
      finalCategory = trimmedCustom;
      if (!CATEGORIES.includes(trimmedCustom) && !customCategories.includes(trimmedCustom)) {
        setCustomCategories([...customCategories, trimmedCustom]);
      }
    }

    const priceNum = parseFloat(editPrice);
    const ratingNum = parseInt(editRating);
    if (isNaN(priceNum) || priceNum < 0) return;

    const updatedVendor: Vendor = {
      ...editingVendor,
      name: editName.trim(),
      specialization: editSpecialization.trim() || undefined,
      category: finalCategory,
      contactPerson: editContactPerson.trim() || undefined,
      contact: editContact.trim(),
      price: priceNum,
      rating: isNaN(ratingNum) ? 5 : ratingNum,
      benefits: editBenefits.trim() || undefined,
      cons: editCons.trim() || undefined,
      photoUrl: editPhotoUrls[0] || undefined,
      photoUrls: editPhotoUrls,
      notes: editNotes.trim(),
    };

    const updatedList = vendors.map(v => v.id === editingVendor.id ? updatedVendor : v);
    onUpdateVendors(updatedList);
    if (activeVendorDetails?.id === editingVendor.id) {
      setActiveVendorDetails(updatedVendor);
    }
    setEditingVendor(null);
  };

  const handleStartEditInstallment = (inst: Installment) => {
    setEditingInstallmentId(inst.id);
    setEditInstAmount(inst.amount.toString());
    setEditInstDueDate(inst.dueDate);
    setEditInstDesc(inst.description);
    setEditInstStatus(inst.status);
  };

  const handleSaveEditInstallment = (instId: string) => {
    if (!activeVendorDetails) return;
    const amt = parseFloat(editInstAmount);
    if (isNaN(amt) || amt <= 0) return;

    const updatedInstallments = activeVendorDetails.installments.map(inst => {
      if (inst.id === instId) {
        return {
          ...inst,
          amount: amt,
          dueDate: editInstDueDate,
          description: editInstDesc || "Cicilan Termin",
          status: editInstStatus
        };
       }
      return inst;
    });

    const updatedVendor = {
      ...activeVendorDetails,
      installments: updatedInstallments
    };

    onUpdateVendors(vendors.map(v => v.id === activeVendorDetails.id ? updatedVendor : v));
    setActiveVendorDetails(updatedVendor);
    setEditingInstallmentId(null);
  };

  const handleAddMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVendorDetails || !meetTitle || !meetDate) return;

    const newMeeting: VendorMeeting = {
      id: crypto.randomUUID(),
      title: meetTitle.trim(),
      date: meetDate,
      time: meetTime.trim() || undefined,
      location: meetLocation.trim() || undefined,
      description: meetDesc.trim() || undefined
    };

    const currentMeetings = activeVendorDetails.meetings || [
      {
        id: "meeting-default-demo",
        title: "Technical Meeting & Food Tasting",
        date: "2026-10-15",
        location: "Showroom Vendor",
        description: "Pertemuan teknis dengan tim vendor untuk fiting busana dan uji coba katering."
      }
    ];

    const updatedVendor = {
      ...activeVendorDetails,
      meetings: [...currentMeetings, newMeeting]
    };

    onUpdateVendors(vendors.map(v => v.id === activeVendorDetails.id ? updatedVendor : v));
    setActiveVendorDetails(updatedVendor);
    setMeetTitle("");
    setMeetDate("");
    setMeetTime("");
    setMeetLocation("");
    setMeetDesc("");
    setIsAddingMeeting(false);
  };

  const handleDeleteMeeting = (meetingId: string) => {
    if (!activeVendorDetails) return;
    if (!window.confirm("Apakah Anda yakin ingin menghapus jadwal pertemuan ini?")) return;

    const currentMeetings = activeVendorDetails.meetings || [
      {
        id: "meeting-default-demo",
        title: "Technical Meeting & Food Tasting",
        date: "2026-10-15",
        location: "Showroom Vendor",
        description: "Pertemuan teknis dengan tim vendor untuk fiting busana dan uji coba katering."
      }
    ];

    const updatedMeetings = currentMeetings.filter(m => m.id !== meetingId);
    const updatedVendor = {
      ...activeVendorDetails,
      meetings: updatedMeetings
    };

    onUpdateVendors(vendors.map(v => v.id === activeVendorDetails.id ? updatedVendor : v));
    setActiveVendorDetails(updatedVendor);
  };

  const handleStartEditMeeting = (meet: VendorMeeting) => {
    setEditingMeetingId(meet.id);
    setEditMeetTitle(meet.title);
    setEditMeetDate(meet.date);
    setEditMeetTime(meet.time || "");
    setEditMeetLocation(meet.location || "");
    setEditMeetDesc(meet.description || "");
  };

  const handleSaveEditMeeting = (meetingId: string) => {
    if (!activeVendorDetails) return;
    const currentMeetings = activeVendorDetails.meetings || [
      {
        id: "meeting-default-demo",
        title: "Technical Meeting & Food Tasting",
        date: "2026-10-15",
        location: "Showroom Vendor",
        description: "Pertemuan teknis dengan tim vendor untuk fiting busana dan uji coba katering."
      }
    ];

    const updatedMeetings = currentMeetings.map(m => {
      if (m.id === meetingId) {
        return {
          ...m,
          title: editMeetTitle.trim(),
          date: editMeetDate,
          time: editMeetTime.trim() || undefined,
          location: editMeetLocation.trim() || undefined,
          description: editMeetDesc.trim() || undefined
        };
      }
      return m;
    });

    const updatedVendor = {
      ...activeVendorDetails,
      meetings: updatedMeetings
    };

    onUpdateVendors(vendors.map(v => v.id === activeVendorDetails.id ? updatedVendor : v));
    setActiveVendorDetails(updatedVendor);
    setEditingMeetingId(null);
  };

  const handleAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) return;

    let finalCategory = category;
    if (showNewCategoryInput) {
      const trimmedCustom = newCustomCategoryInput.trim();
      if (!trimmedCustom) {
        alert("Silakan masukkan nama kategori baru.");
        return;
      }
      finalCategory = trimmedCustom;
      if (!CATEGORIES.includes(trimmedCustom) && !customCategories.includes(trimmedCustom)) {
        setCustomCategories([...customCategories, trimmedCustom]);
      }
    }

    const priceNum = parseFloat(price);
    const ratingNum = parseInt(rating);
    if (isNaN(priceNum) || priceNum < 0) return;

    const newVendor: Vendor = {
      id: crypto.randomUUID(),
      name: name.trim(),
      specialization: specialization.trim() || undefined,
      category: finalCategory,
      contactPerson: contactPerson.trim() || undefined,
      contact: contact.trim(),
      price: priceNum,
      rating: isNaN(ratingNum) ? 5 : ratingNum,
      benefits: benefits.trim() || undefined,
      cons: cons.trim() || undefined,
      photoUrl: photoUrls[0] || photoUrl.trim() || undefined,
      photoUrls: photoUrls.length > 0 ? photoUrls : (photoUrl.trim() ? [photoUrl.trim()] : []),
      notes: notes.trim(),
      status: "Riset",
      installments: [],
      payments: []
    };

    onUpdateVendors([...vendors, newVendor]);
    setName("");
    setSpecialization("");
    setContactPerson("");
    setContact("");
    setPrice("");
    setBenefits("");
    setCons("");
    setPhotoUrl("");
    setPhotoUrls([]);
    setNotes("");
    setCategory("Catering");
    setNewCustomCategoryInput("");
    setShowNewCategoryInput(false);
    setIsAdding(false);
  };

  const handleDeleteVendor = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Apakah Anda yakin ingin menghapus vendor ini?")) {
      onUpdateVendors(vendors.filter(v => v.id !== id));
      setSelectedForComparison(selectedForComparison.filter(cid => cid !== id));
      if (activeVendorDetails?.id === id) {
        setActiveVendorDetails(null);
      }
    }
  };

  const handleUpdateStatus = (id: string, status: Vendor["status"], e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    onUpdateVendors(vendors.map(v => v.id === id ? { ...v, status } : v));
  };

  const handleToggleCompare = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedForComparison.includes(id)) {
      setSelectedForComparison(selectedForComparison.filter(cid => cid !== id));
    } else {
      if (selectedForComparison.length >= 3) {
        alert("Anda hanya dapat membandingkan maksimal 3 vendor secara berdampingan.");
        return;
      }
      setSelectedForComparison([...selectedForComparison, id]);
    }
  };

  // Create installment schedule inside detail view
  const handleAddInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVendorDetails || !instAmount || !instDueDate) return;

    const amt = parseFloat(instAmount);
    if (isNaN(amt) || amt <= 0) return;

    const newInst: Installment = {
      id: crypto.randomUUID(),
      amount: amt,
      dueDate: instDueDate,
      status: "Belum Bayar",
      description: instDesc || "Cicilan Termin Baru"
    };

    const updatedVendor = {
      ...activeVendorDetails,
      installments: [...activeVendorDetails.installments, newInst]
    };

    onUpdateVendors(vendors.map(v => v.id === activeVendorDetails.id ? updatedVendor : v));
    setActiveVendorDetails(updatedVendor);
    setInstAmount("");
    setInstDueDate("");
    setInstDesc("");
  };

  // Settle installment payment
  const handlePayInstallment = (instId: string) => {
    if (!activeVendorDetails) return;

    const updatedInstallments = activeVendorDetails.installments.map(inst => {
      if (inst.id === instId) {
        return {
          ...inst,
          status: "Lunas" as const,
          paidDate: new Date().toISOString().substring(0, 10)
        };
      }
      return inst;
    });

    // Automatically append to payments history too
    const targetInst = activeVendorDetails.installments.find(inst => inst.id === instId);
    let updatedPayments = activeVendorDetails.payments || [];
    if (targetInst) {
      const newPayment: Payment = {
        id: crypto.randomUUID(),
        amount: targetInst.amount,
        date: new Date().toISOString().substring(0, 10),
        description: `Pelunasan: ${targetInst.description}`
      };
      updatedPayments = [...updatedPayments, newPayment];
    }

    const updatedVendor = {
      ...activeVendorDetails,
      installments: updatedInstallments,
      payments: updatedPayments,
      status: updatedInstallments.every(i => i.status === "Lunas") ? ("Lunas" as const) : activeVendorDetails.status
    };

    onUpdateVendors(vendors.map(v => v.id === activeVendorDetails.id ? updatedVendor : v));
    setActiveVendorDetails(updatedVendor);
  };

  const handleAddToActive = (url: string) => {
    if (!activeVendorDetails) return;
    const currentPhotos = activeVendorDetails.photoUrls || (activeVendorDetails.photoUrl ? [activeVendorDetails.photoUrl] : []);
    const updatedPhotos = [...currentPhotos, url];
    const updatedVendor = {
      ...activeVendorDetails,
      photoUrl: updatedPhotos[0] || "",
      photoUrls: updatedPhotos
    };
    onUpdateVendors(vendors.map(v => v.id === activeVendorDetails.id ? updatedVendor : v));
    setActiveVendorDetails(updatedVendor);
  };

  const handleRemoveFromActive = (urlToRemove: string) => {
    if (!activeVendorDetails) return;
    const currentPhotos = activeVendorDetails.photoUrls || (activeVendorDetails.photoUrl ? [activeVendorDetails.photoUrl] : []);
    const updatedPhotos = currentPhotos.filter(url => url !== urlToRemove);
    const updatedVendor = {
      ...activeVendorDetails,
      photoUrl: updatedPhotos[0] || "",
      photoUrls: updatedPhotos
    };
    onUpdateVendors(vendors.map(v => v.id === activeVendorDetails.id ? updatedVendor : v));
    setActiveVendorDetails(updatedVendor);
  };

  // Sync meeting or payment due to Google Calendar
  const handleSyncToCalendar = async (title: string, date: string, desc: string, targetId: string) => {
    if (!isCalendarAuthenticated) {
      onAuthenticateCalendar();
      return;
    }

    setSyncingId(targetId);
    try {
      const success = await onSyncToGoogleCalendar(
        `Wedding Vendor: ${title}`,
        date,
        `${desc}\n\nDisinkronisasikan otomatis melalui Perencana Pernikahan.`
      );
      if (success) {
        alert("Berhasil mensinkronisasikan agenda ke Google Calendar ponsel Anda!");
      } else {
        alert("Gagal sinkronisasi. Hubungkan kembali akun Google Anda.");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan koneksi.");
    } finally {
      setSyncingId(null);
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  };

  const comparedVendorsList = vendors.filter(v => selectedForComparison.includes(v.id));

  return (
    <div id="vendor-management-section" className="space-y-6">
      {/* Top dashboard control block */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-rose-500" />
            Manajemen Vendor & Komparasi Berdampingan
          </h2>
          <p className="text-sm text-gray-500">
            Daftarkan vendor riset Anda, bandingkan fitur & penawaran secara instan, serta jadwalkan termin pembayaran.
          </p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setIsAdding(true)}
            className="bg-rose-500 text-white text-sm px-4 py-2 rounded-lg hover:bg-rose-600 transition flex items-center justify-center gap-1.5 w-full md:w-auto shadow-sm"
          >
            <Plus className="w-4 h-4" /> Tambah Vendor
          </button>
        </div>
      </div>

      {/* Search & Sort Panel */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <input
            type="text"
            placeholder="Cari nama vendor, narahubung, atau catatan khusus..."
            className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <div className="absolute left-3 top-2.5 text-gray-400">
            <Search className="w-4 h-4" />
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">Filter Kategori:</span>
          <select
            className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">Semua Kategori</option>
            {CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
            {customCategories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">Urutkan:</span>
          <select
            className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="default">Default (Urutan Input)</option>
            <option value="category-asc">Kategori (A - Z)</option>
            <option value="name-asc">Nama Vendor (A - Z)</option>
            <option value="price-asc">Harga (Terendah ke Tertinggi)</option>
            <option value="price-desc">Harga (Tertinggi ke Terendah)</option>
            <option value="rating-desc">Rating Tertinggi</option>
          </select>
        </div>
      </div>

      {/* Add Vendor Form */}
      {isAdding && (
        <form onSubmit={handleAddVendor} className="bg-white p-6 rounded-xl border border-rose-100 shadow-sm space-y-4 animate-fadeIn">
          <h3 className="font-semibold text-gray-800 text-sm">Informasi Vendor Baru</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Nama Vendor</label>
              <input
                type="text"
                required
                placeholder="Contoh: Catering Delicia"
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Detail Nama Vendor (Spesialisasi)</label>
              <input
                type="text"
                placeholder="Contoh: Tradisional, Modern, Vegan, dll"
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                value={specialization}
                onChange={e => setSpecialization(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Kategori Vendor</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800"
                value={showNewCategoryInput ? "__new__" : category}
                onChange={e => {
                  if (e.target.value === "__new__") {
                    setShowNewCategoryInput(true);
                  } else {
                    setShowNewCategoryInput(false);
                    setCategory(e.target.value);
                  }
                }}
              >
                {[...CATEGORIES, ...customCategories].map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
                <option value="__new__">+ Tambah Kategori Baru...</option>
              </select>
              {showNewCategoryInput && (
                <div className="mt-1.5">
                  <input
                    type="text"
                    required
                    placeholder="Kategori Baru..."
                    className="w-full border border-rose-300 rounded-lg px-3 py-1 text-xs focus:outline-none focus:border-rose-500 bg-white"
                    value={newCustomCategoryInput}
                    onChange={e => setNewCustomCategoryInput(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Nama Orang / CP Narahubung</label>
              <input
                type="text"
                placeholder="Contoh: Kak Shinta (CP)"
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                value={contactPerson}
                onChange={e => setContactPerson(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Kontak / No HP</label>
              <input
                type="text"
                placeholder="Contoh: 0812-3456-7890"
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                value={contact}
                onChange={e => setContact(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Penawaran Harga (Rp)</label>
              <input
                type="number"
                required
                placeholder="Contoh: 25000000"
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                value={price}
                onChange={e => setPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Rating Penilaian awal (1-5 Bintang)</label>
              <select
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800"
                value={rating}
                onChange={e => setRating(e.target.value)}
              >
                <option value="5">⭐⭐⭐⭐⭐ (5/5)</option>
                <option value="4">⭐⭐⭐⭐ (4/5)</option>
                <option value="3">⭐⭐⭐ (3/5)</option>
                <option value="2">⭐⭐ (2/5)</option>
                <option value="1">⭐ (1/5)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Kelebihan / Benefit / Fasilitas (Baris baru)</label>
              <textarea
                placeholder="Contoh:&#10;- Free Pondokan Es Puter&#10;- Dekorasi Meja VIP"
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                value={benefits}
                onChange={e => setBenefits(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Cons / Kekurangan Vendor (Baris baru)</label>
              <textarea
                placeholder="Contoh:&#10;- Tidak termasuk charge gedung&#10;- Slot tanggal terbatas"
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                value={cons}
                onChange={e => setCons(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Foto Dokumentasi Flyer / Referensi Layanan (Bisa lebih dari 1)</label>
              <div className="space-y-3">
                {/* Manual entry row */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Masukkan URL Foto / Link Instagram..."
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={photoUrl}
                    onChange={e => setPhotoUrl(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (photoUrl.trim()) {
                        setPhotoUrls(prev => [...prev, photoUrl.trim()]);
                        setPhotoUrl("");
                      }
                    }}
                    className="bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition shrink-0"
                  >
                    Tambah URL
                  </button>
                </div>

                {/* Upload row */}
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer bg-white border border-gray-300 hover:border-rose-400 text-gray-700 hover:text-rose-600 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition shadow-2xs">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Foto Komputer (Bisa Pilih Banyak)
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const files = e.target.files;
                        if (!files) return;
                        Array.from(files).forEach((file: any) => {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            if (typeof reader.result === "string") {
                              setPhotoUrls(prev => [...prev, reader.result as string]);
                            }
                          };
                          reader.readAsDataURL(file as any);
                        });
                        e.target.value = ""; // clear
                      }}
                    />
                  </label>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-gray-400">Contoh Cepat:</span>
                    <button
                      type="button"
                      onClick={() => setPhotoUrls(prev => [...prev, "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=600"])}
                      className="bg-gray-50 border border-gray-200 text-gray-600 hover:text-rose-500 rounded text-[10px] px-2 py-0.5 font-medium"
                    >
                      + Flyer
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoUrls(prev => [...prev, "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&q=80&w=600"])}
                      className="bg-gray-50 border border-gray-200 text-gray-600 hover:text-rose-500 rounded text-[10px] px-2 py-0.5 font-medium"
                    >
                      + Katering
                    </button>
                  </div>
                </div>

                {/* Grid of uploaded/added photos */}
                {photoUrls.length > 0 && (
                  <div className="border border-gray-100 rounded-xl p-3 bg-gray-50/50 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block font-mono">Daftar Foto Terpilih ({photoUrls.length})</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {photoUrls.map((url, idx) => (
                        <div key={idx} className="relative bg-white border border-gray-100 p-1.5 rounded-lg shadow-3xs group flex flex-col justify-between">
                          <img
                            src={url}
                            alt={`Preview ${idx + 1}`}
                            className="h-16 w-full object-cover rounded"
                          />
                          <div className="flex gap-1 mt-1.5">
                            <button
                              type="button"
                              onClick={() => setLightboxUrl(url)}
                              className="flex-1 bg-gray-100 hover:bg-rose-50 text-gray-600 hover:text-rose-600 rounded py-1 px-1 flex items-center justify-center gap-0.5 text-[9px] font-bold transition"
                              title="Pratinjau Foto"
                            >
                              <Eye className="w-3 h-3" />
                              Pratinjau
                            </button>
                            <button
                              type="button"
                              onClick={() => setPhotoUrls(prev => prev.filter((_, i) => i !== idx))}
                              className="bg-rose-50 hover:bg-rose-100 text-rose-600 rounded p-1 flex items-center justify-center transition"
                              title="Hapus"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Catatan Tambahan</label>
              <textarea
                placeholder="Contoh: Lokasi vendor dekat venue utama, sudah ada review bagus di sosmed."
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setName("");
                setContactPerson("");
                setContact("");
                setPrice("");
                setBenefits("");
                setCons("");
                setPhotoUrl("");
                setPhotoUrls([]);
                setNotes("");
              }}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg px-4 py-2 text-sm font-medium transition"
            >
              Batal
            </button>
            <button
              type="submit"
              className="bg-rose-500 hover:bg-rose-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition"
            >
              Simpan Vendor
            </button>
          </div>
        </form>
      )}

      {/* Side-by-Side Comparison Box */}
      {selectedForComparison.length > 0 && (
        <div className="bg-gradient-to-tr from-rose-50 to-pink-50/20 border border-rose-100 p-5 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-rose-500" />
              <h3 className="text-base font-bold text-gray-800">Komparasi Vendor Berdampingan</h3>
            </div>
            <button
              onClick={() => setSelectedForComparison([])}
              className="text-xs text-rose-500 hover:underline"
            >
              Reset Komparasi
            </button>
          </div>

          {/* Side-by-Side Grid layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparedVendorsList.map(vendor => (
              <div key={vendor.id} className="bg-white border border-rose-100 rounded-xl p-4 shadow-sm relative flex flex-col justify-between">
                <button
                  onClick={(e) => handleToggleCompare(vendor.id, e)}
                  className="absolute right-2 top-2 p-1 text-gray-400 hover:text-gray-600 rounded-full"
                >
                  <X className="w-4 h-4" />
                </button>

                <div>
                  <span className="bg-rose-50 text-rose-600 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full">
                    {vendor.category}
                  </span>
                  <h4 className="font-bold text-gray-900 mt-2 text-lg">{vendor.name}</h4>
                  <p className="text-sm font-semibold text-rose-500 mt-1">{formatRupiah(vendor.price)}</p>

                  {/* CP & Contact info */}
                  <div className="mt-2 text-xs text-gray-500 space-y-0.5">
                    {vendor.contactPerson && <p className="font-medium text-gray-700">CP: {vendor.contactPerson}</p>}
                    <p className="text-[11px] text-gray-400">Telp: {vendor.contact || "-"}</p>
                  </div>

                  {/* Rating */}
                  <div className="flex items-center gap-1 mt-2">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < (vendor.rating || 5) ? "text-amber-400 fill-amber-400" : "text-gray-200"}`}
                      />
                    ))}
                  </div>

                  {/* Flyer Photo */}
                  {(() => {
                    const photos = vendor.photoUrls && vendor.photoUrls.length > 0 ? vendor.photoUrls : (vendor.photoUrl ? [vendor.photoUrl] : []);
                    if (photos.length === 0) return null;
                    return (
                      <div className="mt-3 space-y-1">
                        <span className="text-[9px] uppercase font-bold text-gray-400 block font-mono">Brosur & Flyer ({photos.length})</span>
                        <div className="grid grid-cols-3 gap-1">
                          {photos.map((url, pIdx) => (
                            <div key={pIdx} className="relative aspect-video">
                              <img 
                                src={url} 
                                alt={`${vendor.name} - ${pIdx + 1}`} 
                                className="h-full w-full object-cover rounded border border-gray-100 shadow-3xs cursor-pointer hover:brightness-95 transition"
                                onClick={() => setLightboxUrl(url)}
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Benefits comparison */}
                  <div className="mt-4 border-t border-gray-100 pt-3">
                    <span className="text-[10px] font-mono uppercase text-emerald-600 font-bold">Kelebihan / Benefit:</span>
                    {vendor.benefits ? (
                      <div className="text-xs text-gray-600 mt-1 space-y-1 font-sans">
                        {vendor.benefits.split("\n").map((line, lidx) => (
                          <p key={lidx} className="flex items-start gap-1">
                            <span className="text-emerald-500 font-bold">•</span>
                            <span>{line.replace(/^-\s*/, "")}</span>
                          </p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 mt-1 italic">Tidak ada rincian benefit</p>
                    )}
                  </div>

                  {/* Cons comparison */}
                  <div className="mt-3 border-t border-gray-100 pt-3">
                    <span className="text-[10px] font-mono uppercase text-rose-600 font-bold">Kekurangan / Cons:</span>
                    {vendor.cons ? (
                      <div className="text-xs text-gray-600 mt-1 space-y-1 font-sans">
                        {vendor.cons.split("\n").map((line, lidx) => (
                          <p key={lidx} className="flex items-start gap-1">
                            <span className="text-rose-400 font-bold">•</span>
                            <span>{line.replace(/^-\s*/, "")}</span>
                          </p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 mt-1 italic">Tidak ada kekurangan dicatat</p>
                    )}
                  </div>

                  {/* Notes comparison */}
                  <div className="mt-3 border-t border-gray-100 pt-3">
                    <span className="text-[10px] font-mono uppercase text-gray-400">Catatan Khusus:</span>
                    <p className="text-xs text-gray-600 mt-1 font-sans italic">
                      "{vendor.notes || "Belum ada catatan"}"
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-gray-100 flex gap-2">
                  <button
                    onClick={() => setActiveVendorDetails(vendor)}
                    className="flex-1 bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold py-2 rounded-lg transition"
                  >
                    Atur Jadwal & Cicilan
                  </button>
                  <button
                    onClick={(e) => startEditingVendor(vendor, e)}
                    className="bg-gray-50 border border-gray-200 hover:border-rose-200 text-gray-700 text-xs font-semibold p-2 rounded-lg transition flex items-center justify-center"
                    title="Edit Data Vendor"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {/* Empty slots placeholders */}
            {[...Array(Math.max(0, 3 - comparedVendorsList.length))].map((_, i) => (
              <div key={i} className="border-2 border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center justify-center text-center bg-gray-50/50 min-h-[300px]">
                <ArrowRightLeft className="w-8 h-8 text-gray-300 mb-2" />
                <p className="text-xs font-semibold text-gray-500">Slot Perbandingan Tersedia</p>
                <p className="text-[10px] text-gray-400 mt-1">Centang box "Komparasi" pada daftar vendor di bawah untuk menampilkan.</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Vendor List Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-600 text-xs font-mono">
                <th className="p-4 text-center">KOMPARASI</th>
                <th className="p-4">NAMA VENDOR</th>
                <th className="p-4">DETAIL/SPESIALISASI</th>
                <th className="p-4">KATEGORI</th>
                <th className="p-4">NARAHUBUNG (CP)</th>
                <th className="p-4">KONTAK / HP</th>
                <th className="p-4 text-right">ESTIMASI BIAYA</th>
                <th className="p-4 text-center">RATING</th>
                <th className="p-4 text-center">ALUR PROSES</th>
                <th className="p-4 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {vendors.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-gray-400">
                    Belum ada vendor terdaftar. Silakan tambahkan vendor riset Anda.
                  </td>
                </tr>
              ) : filteredAndSortedVendors.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-gray-400">
                    Tidak ada vendor yang cocok dengan kriteria pencarian atau filter Anda.
                  </td>
                </tr>
              ) : (
                filteredAndSortedVendors.map(vendor => (
                  <tr
                    key={vendor.id}
                    className="hover:bg-gray-50/40 transition cursor-pointer"
                    onClick={() => setActiveVendorDetails(vendor)}
                  >
                    <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedForComparison.includes(vendor.id)}
                        onChange={(e) => handleToggleCompare(vendor.id, e as any)}
                        className="rounded border-gray-300 text-rose-500 focus:ring-rose-400 h-4 w-4"
                      />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-gray-800">{vendor.name}</span>
                        {vendor.isChosen && (
                          <span 
                            className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.5 rounded-full font-bold shadow-xs"
                            title="Vendor Terpilih Pernikahan"
                          >
                            ★ TERPILIH
                          </span>
                        )}
                        {vendor.photoUrl && (
                          <span 
                            className="bg-rose-100 text-rose-700 text-[9px] px-1.5 py-0.5 rounded font-bold cursor-help"
                            title="Memiliki Lampiran Foto / Flyer"
                          >
                            FOTO
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-gray-600 font-medium text-xs">
                        {vendor.specialization || "-"}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded-full font-medium">
                        {vendor.category}
                      </span>
                    </td>
                    <td className="p-4 text-gray-700 font-medium">
                      {vendor.contactPerson || "-"}
                    </td>
                    <td className="p-4 text-gray-600">
                      {vendor.contact ? (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-gray-400" /> {vendor.contact}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="p-4 text-right font-semibold text-gray-800">
                      {formatRupiah(vendor.price)}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-0.5">
                        {[...Array(5)].map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3.5 h-3.5 ${idx < (vendor.rating || 5) ? "text-amber-400 fill-amber-400" : "text-gray-200"}`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                      <select
                        className="text-xs border border-gray-300 rounded px-2 py-1 bg-white font-medium text-gray-700"
                        value={vendor.status}
                        onChange={(e) => handleUpdateStatus(vendor.id, e.target.value as any, e)}
                      >
                        <option value="Riset">Riset</option>
                        <option value="Dihubungi">Dihubungi</option>
                        <option value="Nego">Nego</option>
                        <option value="DP">DP (Parsial)</option>
                        <option value="Lunas">Lunas</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </td>
                    <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setActiveVendorDetails(vendor)}
                          className="text-xs bg-rose-50 text-rose-600 px-2 py-1 rounded border border-rose-100 hover:bg-rose-100 transition"
                        >
                          Cicilan & Detail
                        </button>
                        <button
                          onClick={(e) => startEditingVendor(vendor, e)}
                          className="text-gray-400 hover:text-rose-500 p-1"
                          title="Edit Data Vendor"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteVendor(vendor.id, e)}
                          className="text-gray-400 hover:text-rose-500 p-1"
                          title="Hapus Vendor"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vendor Details & Installments schedule Modal */}
      {activeVendorDetails && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl animate-scaleUp space-y-6">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <span className="bg-rose-50 text-rose-600 text-xs px-2.5 py-1 rounded-full font-medium">
                  {activeVendorDetails.category}
                </span>
                <h3 className="text-xl font-bold text-gray-900 mt-2">{activeVendorDetails.name}</h3>
                {activeVendorDetails.specialization && (
                  <p className="text-xs text-rose-600 font-semibold italic mt-0.5 mb-1">
                    {activeVendorDetails.specialization}
                  </p>
                )}
                <p className="text-sm text-gray-500">
                  Hubungi: {activeVendorDetails.contactPerson ? `${activeVendorDetails.contactPerson} (${activeVendorDetails.contact})` : activeVendorDetails.contact || "-"}
                </p>
                <div className="mt-2.5">
                  <button
                    onClick={() => {
                      const updated = vendors.map(v => v.id === activeVendorDetails.id ? { ...v, isChosen: !v.isChosen } : v);
                      onUpdateVendors(updated);
                      setActiveVendorDetails({ ...activeVendorDetails, isChosen: !activeVendorDetails.isChosen });
                    }}
                    className={`text-xs px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition ${
                      activeVendorDetails.isChosen 
                        ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700" 
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    {activeVendorDetails.isChosen ? "✓ Vendor Terpilih (Aktif)" : "Tandai Sebagai Vendor Terpilih"}
                  </button>
                </div>
              </div>
              <button
                onClick={() => setActiveVendorDetails(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Price & Status Card */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <span className="text-[10px] font-mono uppercase text-gray-400 block">Total Nilai Kontrak</span>
                <span className="text-xl font-bold text-rose-600 block mt-1">{formatRupiah(activeVendorDetails.price)}</span>
              </div>
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <span className="text-[10px] font-mono uppercase text-gray-400 block">Status Kerja Sama</span>
                <span className="text-lg font-bold text-gray-800 block mt-1">{activeVendorDetails.status}</span>
              </div>
            </div>

            {/* Foto, Kelebihan, Kekurangan, Catatan */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {/* Photo Display / Gallery Manager */}
              <div className="md:col-span-2 bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-2">
                  <span className="text-[10px] font-mono uppercase text-gray-400 font-bold flex items-center gap-1">
                    <span>Dokumentasi Flyer / Referensi Layanan ({(activeVendorDetails.photoUrls && activeVendorDetails.photoUrls.length) || (activeVendorDetails.photoUrl ? 1 : 0)})</span>
                  </span>

                  {/* Upload button & Quick URL */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      type="text"
                      placeholder="Masukkan URL Foto baru..."
                      className="border border-gray-300 rounded px-2 py-1 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400 w-36 sm:w-48"
                      value={detailPhotoInput}
                      onChange={e => setDetailPhotoInput(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (detailPhotoInput.trim()) {
                          handleAddToActive(detailPhotoInput.trim());
                          setDetailPhotoInput("");
                        }
                      }}
                      className="bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold px-2.5 py-1.5 rounded transition"
                    >
                      Tambah URL
                    </button>
                    <label className="cursor-pointer bg-white border border-gray-300 hover:border-rose-400 text-gray-700 hover:text-rose-600 text-[10px] font-bold px-2.5 py-1.5 rounded flex items-center gap-1 transition">
                      <Upload className="w-3 h-3" />
                      Upload
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const files = e.target.files;
                          if (!files) return;
                          Array.from(files).forEach((file: any) => {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              if (typeof reader.result === "string") {
                                handleAddToActive(reader.result as string);
                              }
                            };
                            reader.readAsDataURL(file as any);
                          });
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>

                {(() => {
                  const activePhotos = activeVendorDetails.photoUrls && activeVendorDetails.photoUrls.length > 0 
                    ? activeVendorDetails.photoUrls 
                    : (activeVendorDetails.photoUrl ? [activeVendorDetails.photoUrl] : []);
                  
                  if (activePhotos.length === 0) {
                    return (
                      <div className="text-center py-4 text-xs text-gray-400 italic">
                        Belum ada foto atau flyer yang dilampirkan. Gunakan tombol di atas untuk menambah atau mengunggah foto.
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {activePhotos.map((url, idx) => (
                        <div key={idx} className="bg-white border border-gray-200 p-2 rounded-lg shadow-3xs flex flex-col justify-between">
                          <img
                            src={url}
                            alt={`Flyer ${idx + 1}`}
                            className="h-28 w-full object-cover rounded cursor-pointer hover:brightness-95 transition"
                            onClick={() => setLightboxUrl(url)}
                          />
                          <div className="flex gap-1 mt-2">
                            <button
                              type="button"
                              onClick={() => setLightboxUrl(url)}
                              className="flex-1 bg-gray-100 hover:bg-rose-50 text-gray-600 hover:text-rose-600 rounded py-1 px-1.5 flex items-center justify-center gap-1 text-[10px] font-bold transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Pratinjau
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveFromActive(url)}
                              className="bg-rose-50 hover:bg-rose-100 text-rose-600 rounded p-1.5 flex items-center justify-center transition"
                              title="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Kelebihan */}
              <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100">
                <span className="text-[10px] font-mono uppercase text-emerald-700 block font-bold mb-1.5">Kelebihan / Benefit</span>
                {activeVendorDetails.benefits ? (
                  <ul className="text-xs text-gray-700 space-y-1 list-disc list-inside">
                    {activeVendorDetails.benefits.split("\n").map((b, idx) => (
                      <li key={idx} className="font-sans">{b.replace(/^-\s*/, "")}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-400 italic">Tidak ada kelebihan spesifik yang di-input.</p>
                )}
              </div>

              {/* Kekurangan */}
              <div className="bg-rose-50/40 p-4 rounded-xl border border-rose-100">
                <span className="text-[10px] font-mono uppercase text-rose-700 block font-bold mb-1.5">Kekurangan / Cons</span>
                {activeVendorDetails.cons ? (
                  <ul className="text-xs text-gray-700 space-y-1 list-disc list-inside">
                    {activeVendorDetails.cons.split("\n").map((c, idx) => (
                      <li key={idx} className="font-sans">{c.replace(/^-\s*/, "")}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-400 italic">Tidak ada kekurangan spesifik yang tercatat.</p>
                )}
              </div>

              {/* Catatan Tambahan */}
              <div className="md:col-span-2 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <span className="text-[10px] font-mono uppercase text-gray-400 block font-bold mb-1">Catatan Tambahan</span>
                <p className="text-xs text-gray-700 whitespace-pre-wrap">{activeVendorDetails.notes || "Tidak ada catatan tambahan."}</p>
              </div>
            </div>

            {/* Installments & Due Dates Timeline (Required: payment reminders) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-rose-500" />
                  Jadwal Cicilan & Pengingat Pembayaran
                </h4>
                <button
                  onClick={() => setIsAddingInstallment(!isAddingInstallment)}
                  className="bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition shadow-3xs border border-rose-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAddingInstallment ? "Tutup Form" : "Tambah Cicilan"}
                </button>
              </div>

              {activeVendorDetails.installments && activeVendorDetails.installments.length > 0 ? (
                <div className="space-y-2.5">
                  {activeVendorDetails.installments.map((inst, idx) => {
                    const isDueSoon = new Date(inst.dueDate).getTime() - new Date().getTime() < 7 * 24 * 60 * 60 * 1000 && inst.status !== "Lunas";
                    
                    if (editingInstallmentId === inst.id) {
                      return (
                        <div key={inst.id} className="p-4 rounded-xl border border-rose-100 bg-rose-50/10 space-y-3">
                          <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                            <span className="text-xs font-bold text-gray-700">Edit Termin Cicilan</span>
                            <span className="text-[10px] text-rose-500 font-bold">Ubah Rincian</span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[10px] text-gray-500 mb-1">Jumlah Cicilan (Rp)</label>
                              <input
                                type="number"
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                                value={editInstAmount}
                                onChange={e => setEditInstAmount(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-gray-500 mb-1">Jatuh Tempo</label>
                              <input
                                type="date"
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                                value={editInstDueDate}
                                onChange={e => setEditInstDueDate(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-gray-500 mb-1">Deskripsi</label>
                              <input
                                type="text"
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                                value={editInstDesc}
                                onChange={e => setEditInstDesc(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-gray-500 mb-1">Status</label>
                              <select
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                                value={editInstStatus}
                                onChange={e => setEditInstStatus(e.target.value as any)}
                              >
                                <option value="Belum Bayar">Belum Bayar</option>
                                <option value="Lunas">Lunas</option>
                                <option value="Terlambat">Terlambat</option>
                              </select>
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setEditingInstallmentId(null)}
                              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-3 py-1.5 rounded transition"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditInstallment(inst.id)}
                              className="bg-rose-500 hover:bg-rose-600 text-white font-semibold px-3 py-1.5 rounded transition"
                            >
                              Simpan
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div 
                        key={inst.id || idx} 
                        className={`p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition ${
                          inst.status === "Lunas" 
                            ? "bg-emerald-50/30 border-emerald-100" 
                            : isDueSoon 
                              ? "bg-amber-50 border-amber-200" 
                              : "bg-white border-gray-100"
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="font-bold text-gray-800 text-sm">{inst.description}</p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                            <span className="font-semibold text-rose-500">{formatRupiah(inst.amount)}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" /> Jatuh Tempo: {inst.dueDate}
                            </span>
                            {inst.status !== "Lunas" && isDueSoon && (
                              <span className="bg-amber-100 text-amber-800 font-semibold text-[10px] px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                <AlertTriangle className="w-3 h-3" /> Segera Bayar!
                              </span>
                            )}
                          </div>
                        </div>
 
                        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
                          {/* Sync to phone (Google Calendar integration!) */}
                          <button
                            onClick={() => handleSyncToCalendar(
                              `${activeVendorDetails.name} - ${inst.description}`, 
                              inst.dueDate, 
                              `Batas pembayaran cicilan ${formatRupiah(inst.amount)}`,
                              inst.id
                            )}
                            disabled={syncingId === inst.id}
                            className="bg-white border border-gray-200 hover:border-rose-200 text-gray-700 text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 hover:text-rose-500 transition disabled:opacity-50"
                            title="Sinkronisasikan Tanggal Pembayaran ke Ponsel"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            {syncingId === inst.id ? "Menyinkronkan..." : "Sinc ke Ponsel"}
                          </button>

                          <button
                            onClick={() => handleStartEditInstallment(inst)}
                            className="bg-white border border-gray-200 hover:border-rose-200 text-gray-500 hover:text-rose-600 text-xs p-2 rounded-lg flex items-center justify-center transition"
                            title="Edit Data Cicilan"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
 
                          {inst.status === "Lunas" ? (
                            <span className="bg-emerald-100 text-emerald-800 font-semibold text-xs px-3 py-1.5 rounded-lg">
                              Lunas
                            </span>
                          ) : (
                            <button
                              onClick={() => handlePayInstallment(inst.id)}
                              className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs px-3 py-1.5 rounded-lg transition"
                            >
                              Bayar Cicilan
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-gray-400 italic">Belum ada rencana termin cicilan.</p>
              )}

              {/* Add Installment Form */}
              {isAddingInstallment && (
                <form onSubmit={handleAddInstallment} className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 space-y-3 animate-slideDown">
                  <span className="text-xs font-semibold text-gray-700 block">Daftarkan Termin Cicilan Baru:</span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Jumlah Cicilan (Rp)</label>
                      <input
                        type="number"
                        required
                        placeholder="Contoh: 5000000"
                        className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800"
                        value={instAmount}
                        onChange={e => setInstAmount(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Tanggal Jatuh Tempo</label>
                      <input
                        type="date"
                        required
                        className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800"
                        value={instDueDate}
                        onChange={e => setInstDueDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Deskripsi Termin</label>
                      <input
                        type="text"
                        placeholder="Contoh: Termin 1 (DP 20%)"
                        className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800"
                        value={instDesc}
                        onChange={e => setInstDesc(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddingInstallment(false)}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                    >
                      Tambahkan Rencana Cicilan
                    </button>
                  </div>
                </form>
              )}
            </div>
 
            {/* Scheduled Meetings with Vendor (Google Calendar required integration) */}
            <div className="space-y-4 pt-4 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-rose-500" />
                  Jadwal Pertemuan & Rapat Vendor
                </h4>
                <button
                  onClick={() => setIsAddingMeeting(!isAddingMeeting)}
                  className="bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition shadow-3xs border border-rose-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAddingMeeting ? "Tutup Form" : "Tambah Pertemuan"}
                </button>
              </div>
              <p className="text-xs text-gray-500">
                Atur waktu test food, technical meeting, atau fiting pakaian, lalu sinkronisasikan langsung ke Google Calendar Anda.
              </p>

              {/* Add Meeting Form */}
              {isAddingMeeting && (
                <form onSubmit={handleAddMeeting} className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 space-y-3 animate-slideDown">
                  <span className="text-xs font-semibold text-gray-700 block">Daftarkan Pertemuan Baru:</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Nama / Agenda Pertemuan *</label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Food Tasting & DP Termin 1"
                        className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                        value={meetTitle}
                        onChange={e => setMeetTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Tanggal *</label>
                      <input
                        type="date"
                        required
                        className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                        value={meetDate}
                        onChange={e => setMeetDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Waktu (Jam) (Opsional)</label>
                      <input
                        type="text"
                        placeholder="Contoh: 14:00"
                        className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                        value={meetTime}
                        onChange={e => setMeetTime(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 mb-1">Lokasi Pertemuan (Opsional)</label>
                      <input
                        type="text"
                        placeholder="Contoh: Showroom Utama / Kafe"
                        className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                        value={meetLocation}
                        onChange={e => setMeetLocation(e.target.value)}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] text-gray-500 mb-1">Deskripsi Ringkas / Agenda</label>
                      <input
                        type="text"
                        placeholder="Contoh: Fiting baju kedua sekalian melunasi biaya dekorasi"
                        className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800 focus:outline-none"
                        value={meetDesc}
                        onChange={e => setMeetDesc(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddingMeeting(false)}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                    >
                      Simpan Jadwal Pertemuan
                    </button>
                  </div>
                </form>
              )}

              {/* Dynamic Meetings List */}
              <div className="space-y-3">
                {(() => {
                  const meetingsList = activeVendorDetails.meetings || [
                    {
                      id: "meeting-default-demo",
                      title: "Technical Meeting & Food Tasting",
                      date: "2026-10-15",
                      time: "10:00",
                      location: "Showroom Vendor",
                      description: "Pertemuan teknis dengan tim vendor untuk fiting busana dan uji coba katering."
                    }
                  ];

                  return meetingsList.map((meet, mIdx) => {
                    if (editingMeetingId === meet.id) {
                      return (
                        <div key={meet.id || mIdx} className="p-4 rounded-xl border border-rose-100 bg-rose-50/10 space-y-3">
                          <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                            <span className="text-xs font-bold text-gray-700">Edit Jadwal Pertemuan</span>
                            <span className="text-[10px] text-rose-500 font-bold">Ubah Pertemuan</span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] text-gray-500 mb-1">Agenda Pertemuan</label>
                              <input
                                type="text"
                                required
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800"
                                value={editMeetTitle}
                                onChange={e => setEditMeetTitle(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-gray-500 mb-1">Tanggal</label>
                              <input
                                type="date"
                                required
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800"
                                value={editMeetDate}
                                onChange={e => setEditMeetDate(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-gray-500 mb-1">Jam (Waktu)</label>
                              <input
                                type="text"
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800"
                                value={editMeetTime}
                                onChange={e => setEditMeetTime(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-gray-500 mb-1">Lokasi</label>
                              <input
                                type="text"
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800"
                                value={editMeetLocation}
                                onChange={e => setEditMeetLocation(e.target.value)}
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="block text-[10px] text-gray-500 mb-1">Deskripsi Agenda</label>
                              <input
                                type="text"
                                className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs bg-white text-gray-800"
                                value={editMeetDesc}
                                onChange={e => setEditMeetDesc(e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setEditingMeetingId(null)}
                              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-3 py-1.5 rounded transition"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditMeeting(meet.id)}
                              className="bg-rose-500 hover:bg-rose-600 text-white font-semibold px-3 py-1.5 rounded transition"
                            >
                              Simpan
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={meet.id || mIdx} className="bg-rose-50/30 p-4 rounded-xl border border-rose-100/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-scaleUp">
                        <div className="space-y-1">
                          <p className="font-semibold text-gray-800 text-sm">{meet.title}</p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-rose-400" /> Tanggal: {meet.date}
                            </span>
                            {meet.time && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-rose-400" /> Waktu: {meet.time}
                                </span>
                              </>
                            )}
                            {meet.location && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-rose-400" /> Lokasi: {meet.location}
                                </span>
                              </>
                            )}
                          </div>
                          {meet.description && (
                            <p className="text-xs text-gray-600 italic mt-1 bg-white/40 p-1.5 rounded border border-gray-100/50">{meet.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
                          <button
                            onClick={() => handleSyncToCalendar(
                              `Meeting: ${activeVendorDetails.name} - ${meet.title}`,
                              meet.date,
                              meet.description || `Agenda: ${meet.title}${meet.location ? ` di ${meet.location}` : ""}`,
                              meet.id
                            )}
                            disabled={syncingId === meet.id}
                            className="bg-white border border-gray-200 hover:border-rose-200 text-gray-700 text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 hover:text-rose-500 transition disabled:opacity-50"
                            title="Sinkronisasikan Jadwal ke Ponsel"
                          >
                            <Calendar className="w-3.5 h-3.5 animate-pulse" />
                            {syncingId === meet.id ? "Menyinkronkan..." : "Sinc ke Ponsel"}
                          </button>
                          <button
                            onClick={() => handleStartEditMeeting(meet)}
                            className="bg-white border border-gray-200 hover:border-rose-200 text-gray-500 hover:text-rose-600 text-xs p-2 rounded-lg flex items-center justify-center transition"
                            title="Edit Pertemuan"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          {meet.id !== "meeting-default-demo" && (
                            <button
                              onClick={() => handleDeleteMeeting(meet.id)}
                              className="bg-white border border-gray-200 hover:border-rose-200 text-rose-500 hover:text-rose-600 text-xs p-2 rounded-lg flex items-center justify-center transition"
                              title="Hapus Pertemuan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Vendor Modal */}
      {editingVendor && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl animate-scaleUp space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-gray-800 text-base">Edit Data Vendor: {editingVendor.name}</h3>
              <button
                type="button"
                onClick={() => setEditingVendor(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditVendor} className="space-y-4 text-left">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Nama Vendor</label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Detail Nama Vendor (Spesialisasi)</label>
                  <input
                    type="text"
                    placeholder="Spesialisasi vendor..."
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={editSpecialization}
                    onChange={e => setEditSpecialization(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Kategori Vendor</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800"
                    value={showEditNewCategory ? "__new__" : editCategory}
                    onChange={e => {
                      if (e.target.value === "__new__") {
                        setShowEditNewCategory(true);
                      } else {
                        setShowEditNewCategory(false);
                        setEditCategory(e.target.value);
                      }
                    }}
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    {customCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="__new__">+ Tambah Kategori Baru...</option>
                  </select>

                  {showEditNewCategory && (
                    <div className="mt-2 animate-slideDown">
                      <input
                        type="text"
                        placeholder="Nama Kategori Baru"
                        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                        value={editNewCustomCategoryInput}
                        onChange={e => setEditNewCustomCategoryInput(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Nama CP Narahubung</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={editContactPerson}
                    onChange={e => setEditContactPerson(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Kontak / No HP</label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={editContact}
                    onChange={e => setEditContact(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Penawaran Harga (Rp)</label>
                  <input
                    type="number"
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={editPrice}
                    onChange={e => setEditPrice(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Rating Vendor</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800"
                    value={editRating}
                    onChange={e => setEditRating(e.target.value)}
                  >
                    <option value="5">⭐⭐⭐⭐⭐ (Sempurna)</option>
                    <option value="4">⭐⭐⭐⭐ (Bagus)</option>
                    <option value="3">⭐⭐⭐ (Cukup)</option>
                    <option value="2">⭐⭐ (Kurang)</option>
                    <option value="1">⭐ (Buruk)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Tambah URL Foto / Flyer baru</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Contoh: https://images.unsplash.com/photo-1511795409834-ef04bbd61622"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400"
                    value={editPhotoUrl}
                    onChange={e => setEditPhotoUrl(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (editPhotoUrl.trim()) {
                        setEditPhotoUrls([...editPhotoUrls, editPhotoUrl.trim()]);
                        setEditPhotoUrl("");
                      }
                    }}
                    className="bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100 text-xs px-3 rounded-lg font-bold transition whitespace-nowrap"
                  >
                    Tambah URL
                  </button>
                </div>

                {editPhotoUrls.length > 0 && (
                  <div className="mt-2.5 p-3 bg-gray-50 border border-gray-100 rounded-xl space-y-2">
                    <span className="text-[10px] font-mono uppercase text-gray-400 block font-bold">Daftar Lampiran Foto ({editPhotoUrls.length}):</span>
                    <div className="grid grid-cols-4 gap-2">
                      {editPhotoUrls.map((url, idx) => (
                        <div key={idx} className="relative aspect-video group">
                          <img
                            src={url}
                            alt="Vendor Edit Pratinjau"
                            className="w-full h-full object-cover rounded border border-gray-200"
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={() => setEditPhotoUrls(editPhotoUrls.filter((_, uIdx) => uIdx !== idx))}
                            className="absolute -top-1 -right-1 bg-red-500 text-white p-0.5 rounded-full hover:bg-red-600 transition"
                            title="Hapus Foto"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Kelebihan / Benefit (Pisahkan dengan baris baru)</label>
                <textarea
                  rows={2}
                  placeholder="Kelebihan 1&#10;Kelebihan 2"
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400 font-sans"
                  value={editBenefits}
                  onChange={e => setEditBenefits(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Kekurangan / Cons (Pisahkan dengan baris baru)</label>
                <textarea
                  rows={2}
                  placeholder="Kekurangan 1&#10;Kekurangan 2"
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400 font-sans"
                  value={editCons}
                  onChange={e => setEditCons(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1 font-sans">Catatan Khusus</label>
                <textarea
                  rows={2}
                  placeholder="Tambahkan catatan penting..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400 font-sans"
                  value={editNotes}
                  onChange={e => setEditNotes(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingVendor(null)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg px-4 py-2 text-xs font-medium transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-rose-500 hover:bg-rose-600 text-white rounded-lg px-4 py-2 text-xs font-medium transition"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Large Image Previews */}
      {lightboxUrl && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100] flex items-center justify-center p-4 cursor-zoom-out" onClick={() => setLightboxUrl(null)}>
          <div className="relative max-w-4xl max-h-[85vh] flex items-center justify-center animate-scaleUp" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setLightboxUrl(null)}
              className="absolute -top-12 right-0 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition"
              title="Tutup"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightboxUrl}
              alt="Pratinjau Foto"
              className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl border border-white/10 cursor-default"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      )}
    </div>
  );
}
