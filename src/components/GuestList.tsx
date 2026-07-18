import React, { useState } from "react";
import { 
  Users, 
  Search, 
  Plus, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Mail, 
  Phone,
  QrCode,
  Eye
} from "lucide-react";
import { Guest } from "../types";

interface GuestListProps {
  guests: Guest[];
  onUpdateGuests: (guests: Guest[]) => void;
  permission?: "none" | "view" | "edit";
}

const CATEGORIES = ["Keluarga", "Teman Kantor", "Teman Sekolah", "VVIP", "Lainnya"];

export default function GuestList({ guests, onUpdateGuests, permission = "edit" }: GuestListProps) {
  const isReadOnly = permission === "view";
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("Semua");
  const [filterRsvp, setFilterRsvp] = useState("Semua");

  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSubName, setNewSubName] = useState(""); // Sub-Nama Tamu
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState(""); // Custom category inputted manually
  const [newContact, setNewContact] = useState("");
  const [newInvitedCount, setNewInvitedCount] = useState("2");
  const [newNotes, setNewNotes] = useState("");

  const [activeQrGuest, setActiveQrGuest] = useState<Guest | null>(null);

  // Get dynamic unique categories including any custom ones already in guests list
  const dynamicCategories = Array.from(
    new Set([...CATEGORIES, ...guests.map(g => g.category).filter(Boolean)])
  );

  // Statistics
  const totalGuests = guests.length;
  const totalInvitedPax = guests.reduce((acc, g) => acc + g.invitedCount, 0);
  const confirmedPax = guests
    .filter(g => g.rsvp === "Hadir")
    .reduce((acc, g) => acc + g.invitedCount, 0);
  const declinedPax = guests
    .filter(g => g.rsvp === "Tidak Hadir")
    .reduce((acc, g) => acc + g.invitedCount, 0);
  const pendingPax = guests
    .filter(g => g.rsvp === "Pending")
    .reduce((acc, g) => acc + g.invitedCount, 0);

  const checkedInPax = guests
    .filter(g => g.checkedIn)
    .reduce((acc, g) => acc + g.invitedCount, 0);

  // Filtered guests
  const filteredGuests = guests.filter(g => {
    const matchesSearch = g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (g.subName && g.subName.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          g.contact.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === "Semua" || g.category === filterCategory;
    const matchesRsvp = filterRsvp === "Semua" || g.rsvp === filterRsvp;
    return matchesSearch && matchesCategory && matchesRsvp;
  });

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const pax = parseInt(newInvitedCount);
    if (isNaN(pax) || pax <= 0) return;

    // Use custom category if option "+ Buat Kategori Baru" is selected
    let finalCategory = newCategory;
    if (newCategory === "CUSTOM") {
      finalCategory = customCategory.trim() || "Lainnya";
    }

    const newGuest: Guest = {
      id: crypto.randomUUID(),
      name: newName.trim(),
      subName: newSubName.trim() || undefined,
      rsvp: "Pending",
      category: finalCategory,
      contact: newContact.trim(),
      invitedCount: pax,
      checkedIn: false,
      notes: newNotes.trim() || undefined
    };

    onUpdateGuests([...guests, newGuest]);
    setNewName("");
    setNewSubName("");
    setNewCategory(CATEGORIES[0]);
    setCustomCategory("");
    setNewContact("");
    setNewInvitedCount("2");
    setNewNotes("");
    setIsAdding(false);
  };

  const handleDeleteGuest = (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus tamu ini?")) {
      onUpdateGuests(guests.filter(g => g.id !== id));
    }
  };

  const handleUpdateRsvp = (id: string, rsvp: Guest["rsvp"]) => {
    onUpdateGuests(guests.map(g => g.id === id ? { ...g, rsvp } : g));
  };

  const handleToggleCheckin = (id: string) => {
    onUpdateGuests(guests.map(g => g.id === id ? { ...g, checkedIn: !g.checkedIn } : g));
  };

  return (
    <div id="guest-list-section" className="space-y-6 animate-fadeIn">
      {isReadOnly && (
        <div className="bg-blue-50 border border-blue-100 p-3.5 rounded-xl flex items-center justify-between text-blue-800 text-xs font-semibold animate-fadeIn">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-blue-500" />
            <span>Mode Lihat Saja (Read-Only) — Hak akses Anda dibatasi untuk melihat daftar tamu saja.</span>
          </div>
          <span className="bg-blue-500 text-white font-mono text-[9px] px-2.5 py-0.5 rounded-full font-bold">AKSES TERBATAS</span>
        </div>
      )}
      {/* Upper stats summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* Total Pax */}
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm text-center">
          <Users className="w-5 h-5 mx-auto text-gray-400 mb-1" />
          <p className="text-xs text-gray-500 uppercase font-mono">Total Tamu</p>
          <h3 className="text-xl font-bold text-gray-800 mt-1">{totalGuests} Tamu</h3>
          <p className="text-[10px] text-gray-400">({totalInvitedPax} Pax)</p>
        </div>

        {/* Confirmed Pax */}
        <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm text-center">
          <CheckCircle className="w-5 h-5 mx-auto text-emerald-500 mb-1" />
          <p className="text-xs text-emerald-500 uppercase font-mono">Hadir (RSVP)</p>
          <h3 className="text-xl font-bold text-gray-800 mt-1">{confirmedPax} Pax</h3>
          <p className="text-[10px] text-gray-400">Telah konfirmasi</p>
        </div>

        {/* Declined Pax */}
        <div className="bg-white p-4 rounded-xl border border-red-100 shadow-sm text-center">
          <XCircle className="w-5 h-5 mx-auto text-red-500 mb-1" />
          <p className="text-xs text-red-500 uppercase font-mono">Tidak Hadir</p>
          <h3 className="text-xl font-bold text-gray-800 mt-1">{declinedPax} Pax</h3>
          <p className="text-[10px] text-gray-400">Tolak undangan</p>
        </div>

        {/* Pending Pax */}
        <div className="bg-white p-4 rounded-xl border border-amber-100 shadow-sm text-center">
          <Clock className="w-5 h-5 mx-auto text-amber-500 mb-1" />
          <p className="text-xs text-amber-500 uppercase font-mono">Pending</p>
          <h3 className="text-xl font-bold text-gray-800 mt-1">{pendingPax} Pax</h3>
          <p className="text-[10px] text-gray-400">Belum merespon</p>
        </div>

        {/* Checked In */}
        <div className="bg-white p-4 rounded-xl border border-rose-100 shadow-sm text-center col-span-2 md:col-span-1">
          <QrCode className="w-5 h-5 mx-auto text-rose-500 mb-1" />
          <p className="text-xs text-rose-500 uppercase font-mono">Check-in Acara</p>
          <h3 className="text-xl font-bold text-gray-800 mt-1">{checkedInPax} Pax</h3>
          <p className="text-[10px] text-gray-400">Hadir di lokasi ({Math.round((checkedInPax / (confirmedPax || 1)) * 100)}%)</p>
        </div>
      </div>

      {/* Progress Bars for RSVP and Attendance */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="flex justify-between items-center text-xs font-semibold text-gray-600 mb-1">
            <span>Konfirmasi Kehadiran (RSVP)</span>
            <span>{Math.round(((confirmedPax + declinedPax) / (totalInvitedPax || 1)) * 100)}% Responded</span>
          </div>
          <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden flex">
            <div 
              style={{ width: `${(confirmedPax / (totalInvitedPax || 1)) * 100}%` }}
              className="bg-emerald-500 h-full"
              title="Hadir"
            />
            <div 
              style={{ width: `${(declinedPax / (totalInvitedPax || 1)) * 100}%` }}
              className="bg-red-400 h-full"
              title="Tidak Hadir"
            />
          </div>
          <div className="flex justify-between text-[10px] text-gray-400 mt-1">
            <span>Hadir: {confirmedPax} pax</span>
            <span>Tidak: {declinedPax} pax</span>
            <span>Belum: {pendingPax} pax</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center text-xs font-semibold text-gray-600 mb-1">
            <span>Tamu Datang di Venue (Real-Time)</span>
            <span>{Math.round((checkedInPax / (totalInvitedPax || 1)) * 100)}% dari Total</span>
          </div>
          <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
            <div 
              style={{ width: `${(checkedInPax / (totalInvitedPax || 1)) * 100}%` }}
              className="bg-rose-500 h-full"
            />
          </div>
          <div className="flex justify-between text-[10px] text-gray-400 mt-1">
            <span>Datang: {checkedInPax} pax</span>
            <span>Belum Datang: {totalInvitedPax - checkedInPax} pax</span>
          </div>
        </div>
      </div>

      {/* Quick Category Filter Pills */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-2">
        <span className="text-[10px] font-mono uppercase text-gray-400 font-bold block">Quick Filter Kategori Tamu</span>
        <div className="flex flex-wrap gap-2">
          {["Semua", ...dynamicCategories].map(cat => {
            const isActive = filterCategory === cat;
            let emoji = "📎";
            if (cat === "Semua") emoji = "🌐";
            else if (cat === "Keluarga") emoji = "👨‍👩‍👧‍👦";
            else if (cat === "Teman Kantor") emoji = "💼";
            else if (cat === "Teman Sekolah") emoji = "🎓";
            else if (cat === "VVIP") emoji = "⭐";
            
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`text-xs px-3.5 py-2 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                  isActive 
                    ? "bg-rose-500 text-white shadow-sm" 
                    : "bg-slate-50 hover:bg-rose-50 text-gray-600 hover:text-rose-600 border border-slate-100 hover:border-rose-100"
                }`}
              >
                <span>{emoji}</span>
                <span>{cat}</span>
                <span className={`text-[9px] px-1.5 py-0.2 rounded-full ${isActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-400"}`}>
                  {cat === "Semua" ? guests.length : guests.filter(g => g.category === cat).length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters & Actions Block */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
          {/* Search bar */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari nama, sub-nama, kontak..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-rose-400 bg-gray-50/50"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Filter Category */}
          <select
            className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white"
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
          >
            <option value="Semua">Kategori: Semua</option>
            {dynamicCategories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          {/* Filter RSVP */}
          <select
            className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white"
            value={filterRsvp}
            onChange={e => setFilterRsvp(e.target.value)}
          >
            <option value="Semua">RSVP: Semua</option>
            <option value="Pending">Pending</option>
            <option value="Hadir">Hadir</option>
            <option value="Tidak Hadir">Tidak Hadir</option>
          </select>
        </div>

        {!isReadOnly && (
          <button
            onClick={() => setIsAdding(true)}
            className="bg-rose-500 text-white text-sm px-4 py-2 rounded-lg hover:bg-rose-600 transition flex items-center gap-1 w-full md:w-auto justify-center shadow-sm font-semibold animate-fadeIn"
          >
            <Plus className="w-4 h-4" /> Tambah Tamu
          </button>
        )}
      </div>

      {/* Add guest form */}
      {isAdding && (
        <form onSubmit={handleAddGuest} className="p-5 bg-rose-50/30 border border-rose-100 rounded-xl space-y-4 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Nama Tamu <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                placeholder="Contoh: Budi Santoso"
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-rose-400 text-gray-800"
                value={newName}
                onChange={e => setNewName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Sub-Nama Tamu <span className="text-gray-400 font-normal">(Detail Tambahan)</span></label>
              <input
                type="text"
                placeholder="Contoh: & Istri / Keluarga / Jabatan"
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-rose-400 text-gray-800"
                value={newSubName}
                onChange={e => setNewSubName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Kategori Tamu</label>
              <div className="space-y-1.5">
                <select
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-rose-400 text-gray-800"
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value)}
                >
                  {dynamicCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="CUSTOM" className="text-rose-600 font-bold">+ Buat Kategori Baru...</option>
                </select>

                {newCategory === "CUSTOM" && (
                  <input
                    type="text"
                    required
                    placeholder="Tulis Kategori Baru..."
                    className="w-full border border-rose-300 rounded px-3 py-1 text-xs bg-white focus:outline-none focus:border-rose-400 text-gray-800 animate-fadeIn"
                    value={customCategory}
                    onChange={e => setCustomCategory(e.target.value)}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Kontak (HP / WhatsApp / Email)</label>
              <input
                type="text"
                placeholder="Contoh: +6281234567"
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-rose-400 text-gray-800"
                value={newContact}
                onChange={e => setNewContact(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Jumlah Undangan (Pax)</label>
              <input
                type="number"
                required
                min="1"
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-rose-400 text-gray-800"
                value={newInvitedCount}
                onChange={e => setNewInvitedCount(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Catatan Khusus <span className="text-gray-400 font-normal">(Opsional)</span></label>
              <input
                type="text"
                placeholder="Keterangan meja, alergi, dsb."
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-rose-400 text-gray-800"
                value={newNotes}
                onChange={e => setNewNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-rose-100/30">
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setNewName("");
                setNewSubName("");
                setNewCategory(CATEGORIES[0]);
                setCustomCategory("");
                setNewContact("");
                setNewInvitedCount("2");
                setNewNotes("");
              }}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg px-4 py-2 text-xs font-semibold transition"
            >
              Batal
            </button>
            <button
              type="submit"
              className="bg-rose-500 hover:bg-rose-600 text-white rounded-lg px-5 py-2 text-xs font-semibold transition shadow-sm"
            >
              Simpan Tamu
            </button>
          </div>
        </form>
      )}

      {/* Guest Table list */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-600 text-xs font-mono">
                <th className="p-4">NAMA</th>
                <th className="p-4">KATEGORI</th>
                <th className="p-4">KONTAK</th>
                <th className="p-4 text-center">PAX</th>
                <th className="p-4 text-center">RSVP</th>
                <th className="p-4 text-center">CHECK-IN VENUE</th>
                <th className="p-4 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">
                    Tidak ditemukan tamu yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredGuests.map(guest => (
                  <tr key={guest.id} className="hover:bg-gray-50/50 transition">
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-800">{guest.name}</span>
                        {guest.subName && (
                          <span className="text-xs text-rose-600/90 font-medium italic">
                            {guest.subName}
                          </span>
                        )}
                        {guest.notes && <span className="text-xs text-gray-400 mt-0.5">{guest.notes}</span>}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded font-medium">
                        {guest.category}
                      </span>
                    </td>
                    <td className="p-4 text-gray-600">
                      {guest.contact || "-"}
                    </td>
                    <td className="p-4 text-center font-semibold text-gray-800">
                      {guest.invitedCount}
                    </td>
                    <td className="p-4">
                      {isReadOnly ? (
                        <div className="text-center">
                          <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${
                            guest.rsvp === "Hadir" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                            guest.rsvp === "Tidak Hadir" ? "bg-red-50 text-red-700 border border-red-100" : "bg-amber-50 text-amber-700 border border-amber-100"
                          }`}>
                            {guest.rsvp}
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-center items-center gap-1">
                          <button
                            onClick={() => handleUpdateRsvp(guest.id, "Hadir")}
                            className={`p-1.5 rounded-full transition ${guest.rsvp === "Hadir" ? "bg-emerald-100 text-emerald-700" : "bg-gray-50 hover:bg-emerald-50 text-gray-400"}`}
                            title="Hadir"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleUpdateRsvp(guest.id, "Tidak Hadir")}
                            className={`p-1.5 rounded-full transition ${guest.rsvp === "Tidak Hadir" ? "bg-red-100 text-red-700" : "bg-gray-50 hover:bg-red-50 text-gray-400"}`}
                            title="Tidak Hadir"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleUpdateRsvp(guest.id, "Pending")}
                            className={`p-1.5 rounded-full transition ${guest.rsvp === "Pending" ? "bg-amber-100 text-amber-700" : "bg-gray-50 hover:bg-amber-50 text-gray-400"}`}
                            title="Pending"
                          >
                            <Clock className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {isReadOnly ? (
                        <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                          guest.checkedIn 
                            ? "bg-rose-50 text-rose-600 border-rose-200" 
                            : "bg-gray-50 text-gray-400 border-gray-200"
                        }`}>
                          {guest.checkedIn ? "Checked In" : "Belum Datang"}
                        </span>
                      ) : (
                        <button
                          onClick={() => handleToggleCheckin(guest.id)}
                          className={`text-xs font-semibold px-3 py-1 rounded-full transition border ${
                            guest.checkedIn 
                              ? "bg-rose-50 text-rose-600 border-rose-200" 
                              : "bg-gray-50 text-gray-400 border-gray-200 hover:bg-rose-50/30"
                          }`}
                        >
                          {guest.checkedIn ? "Checked In" : "Belum Datang"}
                        </button>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setActiveQrGuest(guest)}
                          className="text-gray-400 hover:text-rose-500 p-1"
                          title="Tampilkan Kode QR Undangan"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        {!isReadOnly && (
                          <button
                            onClick={() => handleDeleteGuest(guest.id)}
                            className="text-gray-400 hover:text-rose-500 p-1"
                            title="Hapus Tamu"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Code Simulation dialog */}
      {activeQrGuest && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-xl animate-scaleUp">
            <h3 className="text-base font-bold text-gray-800">Undangan Elektronik (QR Code)</h3>
            <p className="text-xs text-gray-500 mt-1 mb-6">Tunjukkan kode QR ini pada saat pendaftaran masuk venue pernikahan.</p>
            
            <div className="bg-rose-50/50 p-6 rounded-xl inline-block border border-rose-100">
              {/* SVG representation of custom elegant QR */}
              <svg className="w-44 h-44 mx-auto text-rose-500" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="5" y="5" width="25" height="25" rx="2" />
                <rect x="10" y="10" width="15" height="15" fill="currentColor" stroke="none" />
                <rect x="70" y="5" width="25" height="25" rx="2" />
                <rect x="75" y="10" width="15" height="15" fill="currentColor" stroke="none" />
                <rect x="5" y="70" width="25" height="25" rx="2" />
                <rect x="10" y="75" width="15" height="15" fill="currentColor" stroke="none" />
                
                {/* Random QR block pixels */}
                <path d="M 40 10 H 50 M 45 15 H 60 M 40 25 H 45 M 55 5 H 60 M 70 40 H 80 M 85 45 H 90 M 75 55 H 85 M 10 40 H 20 M 15 45 H 30 M 5 55 H 15 M 40 40 H 50 M 45 50 H 60 M 55 55 H 60 M 40 70 H 50 M 45 75 H 60 M 55 85 H 65 M 70 70 H 80 M 75 80 H 90 M 85 85 H 95" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>

            <div className="mt-6">
              <h4 className="font-semibold text-gray-800 text-sm">{activeQrGuest.name}</h4>
              <p className="text-xs text-rose-600 font-semibold mt-1">{activeQrGuest.category} • {activeQrGuest.invitedCount} Pax</p>
              {activeQrGuest.checkedIn ? (
                <div className="mt-3 bg-emerald-50 text-emerald-600 text-xs font-semibold py-1 rounded-full border border-emerald-100">
                  Sudah Ter-Check-in di Lokasi
                </div>
              ) : (
                <button
                  onClick={() => {
                    handleToggleCheckin(activeQrGuest.id);
                    setActiveQrGuest({ ...activeQrGuest, checkedIn: true });
                  }}
                  className="mt-3 w-full bg-rose-500 text-white text-xs font-semibold py-2 rounded-lg hover:bg-rose-600 transition"
                >
                  Konfirmasi Check-in Sekarang
                </button>
              )}
            </div>

            <button
              onClick={() => setActiveQrGuest(null)}
              className="mt-4 text-xs text-gray-400 hover:text-gray-600 underline"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
