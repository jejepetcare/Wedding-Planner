import React, { useState } from "react";
import { 
  Users, 
  Copy, 
  Check, 
  Send, 
  Heart, 
  Wifi, 
  Smartphone,
  Share2,
  Lock,
  Shield,
  Trash2,
  Plus,
  Key,
  Eye,
  Edit2
} from "lucide-react";
import { CustomRole } from "../types";

interface CollaborationProps {
  weddingId: string;
  partnerEmail: string;
  ownerEmail: string;
  userEmail: string;
  onUpdatePartnerEmail: (email: string) => void;
  onJoinWeddingId: (id: string) => void;
  onCreateNewWedding: () => void;
  roles?: CustomRole[];
  onUpdateRoles?: (roles: CustomRole[]) => void;
  userRole?: string;
  permission?: "none" | "view" | "edit";
  onPreviewRole?: (role: CustomRole | null) => void;
}

export default function Collaboration({
  weddingId,
  partnerEmail,
  ownerEmail,
  userEmail,
  onUpdatePartnerEmail,
  onJoinWeddingId,
  onCreateNewWedding,
  roles = [],
  onUpdateRoles,
  userRole = "Mempelai Utama (Admin)",
  permission = "edit",
  onPreviewRole
}: CollaborationProps) {
  const [copied, setCopied] = useState(false);
  const [partnerInput, setPartnerInput] = useState(partnerEmail);
  const [joinInput, setJoinInput] = useState("");
  
  // Custom role form states
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRolePin, setNewRolePin] = useState("");
  const [permDashboard, setPermDashboard] = useState<"none" | "view" | "edit">("view");
  const [permLamaran, setPermLamaran] = useState<"none" | "view" | "edit">("edit");
  const [permVendors, setPermVendors] = useState<"none" | "view" | "edit">("view");
  const [permGuests, setPermGuests] = useState<"none" | "view" | "edit">("view");
  const [permKua, setPermKua] = useState<"none" | "view" | "edit">("none");
  const [permCollaboration, setPermCollaboration] = useState<"none" | "view" | "edit">("none");

  const handleCopyId = () => {
    navigator.clipboard.writeText(weddingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSavePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerInput.trim()) return;
    onUpdatePartnerEmail(partnerInput.trim());
    alert(`Pasangan Anda dengan email ${partnerInput} telah terdaftar untuk kolaborasi!`);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinInput.trim()) return;
    onJoinWeddingId(joinInput.trim());
    setJoinInput("");
  };

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim() || newRolePin.length !== 6) {
      alert("Nama harus diisi dan PIN harus tepat 6 digit angka!");
      return;
    }

    // Check PIN format
    if (!/^\d{6}$/.test(newRolePin)) {
      alert("PIN harus berupa 6 digit angka saja!");
      return;
    }

    // Check pin conflicts (excluding the current editing role)
    const isPinConflict = newRolePin === "123456" || roles.some(r => r.id !== editingRoleId && r.pin === newRolePin);
    if (isPinConflict) {
      alert("PIN ini sudah digunakan oleh role lain! Silakan tentukan PIN 6-digit yang unik.");
      return;
    }

    if (editingRoleId) {
      // Edit mode
      const updatedRoles = roles.map(r => {
        if (r.id === editingRoleId) {
          return {
            ...r,
            name: newRoleName.trim(),
            pin: newRolePin,
            permissions: {
              dashboard: permDashboard,
              lamaran: permLamaran,
              vendors: permVendors,
              guests: permGuests,
              kua: permKua,
              collaboration: permCollaboration
            }
          };
        }
        return r;
      });
      onUpdateRoles?.(updatedRoles);
      alert(`PIN Akses Mandiri untuk "${newRoleName.trim()}" berhasil diperbarui!`);
      handleCancelEdit();
    } else {
      // Add mode
      const newRole: CustomRole = {
        id: "role_" + Date.now(),
        name: newRoleName.trim(),
        pin: newRolePin,
        permissions: {
          dashboard: permDashboard,
          lamaran: permLamaran,
          vendors: permVendors,
          guests: permGuests,
          kua: permKua,
          collaboration: permCollaboration
        }
      };

      const updatedRoles = [...roles, newRole];
      onUpdateRoles?.(updatedRoles);
      alert(`PIN Akses Mandiri untuk "${newRole.name}" berhasil dibuat!`);
      
      // Reset form
      setNewRoleName("");
      setNewRolePin("");
      setPermDashboard("view");
      setPermLamaran("edit");
      setPermVendors("view");
      setPermGuests("view");
      setPermKua("none");
      setPermCollaboration("none");
    }
  };

  const handleStartEdit = (role: CustomRole) => {
    setEditingRoleId(role.id);
    setNewRoleName(role.name);
    setNewRolePin(role.pin);
    setPermDashboard(role.permissions.dashboard);
    setPermLamaran(role.permissions.lamaran || "edit");
    setPermVendors(role.permissions.vendors);
    setPermGuests(role.permissions.guests);
    setPermKua(role.permissions.kua);
    setPermCollaboration(role.permissions.collaboration);
  };

  const handleCancelEdit = () => {
    setEditingRoleId(null);
    setNewRoleName("");
    setNewRolePin("");
    setPermDashboard("view");
    setPermVendors("view");
    setPermGuests("view");
    setPermKua("none");
    setPermCollaboration("none");
  };

  const handleDeleteRole = (roleId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus PIN akses ini? Pengguna dengan PIN ini tidak akan bisa masuk lagi.")) return;
    const updatedRoles = roles.filter(r => r.id !== roleId);
    onUpdateRoles?.(updatedRoles);
    if (editingRoleId === roleId) {
      handleCancelEdit();
    }
  };

  const renderPermissionBadge = (type: "none" | "view" | "edit") => {
    switch (type) {
      case "none":
        return <span className="bg-slate-100 text-slate-400 text-[10px] px-2 py-0.5 rounded-full font-semibold border border-slate-200">Tidak Ada</span>;
      case "view":
        return <span className="bg-blue-50 text-blue-600 border border-blue-100 text-[10px] px-2 py-0.5 rounded-full font-semibold">Lihat Saja</span>;
      case "edit":
        return <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[10px] px-2 py-0.5 rounded-full font-semibold">Bisa Edit</span>;
    }
  };

  const isOwner = userEmail === ownerEmail || userRole === "Mempelai Utama (Admin)";
  const isReadOnly = permission === "view";

  return (
    <div id="collaboration-section" className="space-y-6">
      {/* Upper info card */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Heart className="w-5 h-5 text-rose-500 fill-rose-500 animate-pulse" />
          <h2 className="text-lg font-semibold text-gray-800">Kolaborasi Real-Time Pasangan & Keluarga</h2>
        </div>
        <p className="text-sm text-gray-500">
          Undang pasangan dan keluarga Anda untuk merencanakan pernikahan bersama. Semua perubahan anggaran, daftar tamu, vendor, dan dokumen KUA akan disinkronisasikan secara instan lintas perangkat. Atur PIN khusus dan hak akses mandiri agar setiap orang hanya dapat mengakses menu yang ditentukan.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Share Section (Your Wedding ID) */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
              <Share2 className="w-4 h-4 text-rose-500" /> Undangan Kode Pernikahan Anda
            </h3>
            <p className="text-xs text-gray-400">
              Bagikan kode unik ini kepada pasangan Anda agar mereka dapat mengakses dan mengedit rencana pernikahan Anda secara real-time.
            </p>

            <div className="bg-rose-50/50 border border-rose-100 p-3.5 rounded-xl flex items-center justify-between">
              <span className="font-mono text-xs text-rose-700 select-all overflow-hidden text-ellipsis mr-2">{weddingId || "Loading..."}</span>
              <button
                onClick={handleCopyId}
                className="bg-white hover:bg-rose-100 border border-rose-200 text-rose-600 p-2 rounded-lg transition shrink-0 flex items-center gap-1 text-xs font-semibold"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                {copied ? "Tersalin" : "Salin Kode"}
              </button>
            </div>
          </div>

          {/* Partner Email Setup */}
          <form onSubmit={handleSavePartner} className="space-y-2.5 pt-4 border-t border-gray-100 mt-4">
            <h4 className="text-xs font-bold text-gray-800">Email Pasangan Anda (Bride / Groom)</h4>
            <p className="text-[10px] text-gray-400">Hubungkan email pasangan Anda agar hak akses kolaborasi diberikan secara aman.</p>
            <div className="flex gap-2">
              <input
                type="email"
                required
                disabled={isReadOnly}
                placeholder="email.pasangan@gmail.com"
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm disabled:bg-gray-50"
                value={partnerInput}
                onChange={e => setPartnerInput(e.target.value)}
              />
              <button
                type="submit"
                disabled={isReadOnly}
                className="bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs px-4 py-2 rounded-lg transition flex items-center gap-1 shrink-0 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> Hubungkan
              </button>
            </div>
            {partnerEmail && (
              <p className="text-[10px] text-emerald-600 font-semibold mt-1">
                ✔ Terhubung dengan: {partnerEmail}
              </p>
            )}
          </form>
        </div>

        {/* Join Section */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
              <Users className="w-4 h-4 text-rose-500" /> Bergabung ke Pernikahan Pasangan
            </h3>
            <p className="text-xs text-gray-400">
              Apakah pasangan Anda sudah membuat rencana pernikahan terlebih dahulu? Masukkan kode pernikahan mereka di bawah untuk beralih dan menyunting rencana yang sama secara sinkron.
            </p>

            <form onSubmit={handleJoin} className="space-y-2">
              <input
                type="text"
                required
                disabled={isReadOnly}
                placeholder="Masukkan Kode Pernikahan Pasangan..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-rose-400 bg-white disabled:bg-gray-50"
                value={joinInput}
                onChange={e => setJoinInput(e.target.value)}
              />
              <button
                type="submit"
                disabled={isReadOnly}
                className="w-full bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs py-2 rounded-lg transition disabled:opacity-50"
              >
                Gabung Rencana Pasangan
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-gray-100 mt-4 text-center">
            <p className="text-xs text-gray-500">Atau ingin memisahkan rencana dan membuat yang baru?</p>
            <button
              onClick={onCreateNewWedding}
              disabled={isReadOnly}
              className="mt-2 text-xs font-semibold text-rose-500 hover:underline disabled:opacity-50"
            >
              Buat Rencana Pernikahan Baru
            </button>
          </div>
        </div>
      </div>

      {/* Setup Login PIN ID & Hak Akses Section */}
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-6">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
          <Key className="w-5 h-5 text-rose-500" />
          <div>
            <h3 className="font-bold text-gray-800 text-base">Setup Login PIN ID & Hak Akses</h3>
            <p className="text-xs text-gray-400">Buat PIN 6-digit mandiri untuk Bride, Groom, atau Keluarga Besar dengan hak akses custom.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Buat PIN Akses Baru Form */}
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
            {isOwner && !isReadOnly ? (
              /* Role Form Creator */
              <form onSubmit={handleAddRole} className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-gray-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    {editingRoleId ? <Edit2 className="w-4 h-4 text-amber-500 animate-pulse" /> : <Plus className="w-4 h-4 text-rose-500" />}
                    {editingRoleId ? `Edit PIN Akses: ${newRoleName}` : "Buat PIN Akses Baru"}
                  </span>
                  {editingRoleId && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="text-[10px] text-rose-500 hover:text-rose-700 font-semibold"
                    >
                      Batal Edit
                    </button>
                  )}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Nama Identitas / Role (Contoh: Mempelai Wanita (Tias), Keluarga Bapak Andi)</label>
                    <input
                      type="text"
                      required
                      placeholder="Masukkan nama pengguna PIN..."
                      className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800"
                      value={newRoleName}
                      onChange={e => setNewRoleName(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">PIN Khusus (6 Digit Angka Unik)</label>
                    <input
                      type="text"
                      pattern="\d*"
                      maxLength={6}
                      required
                      placeholder="Contoh: 888999"
                      className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs bg-white text-gray-800 text-center tracking-widest font-mono font-bold"
                      value={newRolePin}
                      onChange={e => setNewRolePin(e.target.value)}
                    />
                  </div>
                </div>

                {/* Granular Permissions Controls */}
                <div className="space-y-3 pt-2">
                  <span className="block text-[11px] font-bold text-gray-600">Konfigurasi Hak Akses Fitur:</span>
                  
                  <div className="space-y-2">
                    {/* 1. Dashboard Anggaran */}
                    <div className="bg-white p-3 rounded-lg border border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-[11px] font-bold text-gray-700 flex items-center gap-1">💰 Dashboard Anggaran</span>
                      <div className="flex flex-wrap items-center gap-3">
                        {/* Sembunyikan */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permDashboard"
                            checked={permDashboard === "none"}
                            onChange={() => setPermDashboard("none")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permDashboard === "none" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permDashboard === "none" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permDashboard === "none" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Sembunyikan</span>
                        </label>
                        {/* Bisa Lihat */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permDashboard"
                            checked={permDashboard === "view"}
                            onChange={() => setPermDashboard("view")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permDashboard === "view" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permDashboard === "view" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permDashboard === "view" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Lihat</span>
                        </label>
                        {/* Bisa Edit */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permDashboard"
                            checked={permDashboard === "edit"}
                            onChange={() => setPermDashboard("edit")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permDashboard === "edit" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permDashboard === "edit" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permDashboard === "edit" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Edit</span>
                        </label>
                      </div>
                    </div>

                    {/* 2. Manajemen Vendor */}
                    <div className="bg-white p-3 rounded-lg border border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-[11px] font-bold text-gray-700 flex items-center gap-1">💼 Manajemen Vendor</span>
                      <div className="flex flex-wrap items-center gap-3">
                        {/* Sembunyikan */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permVendors"
                            checked={permVendors === "none"}
                            onChange={() => setPermVendors("none")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permVendors === "none" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permVendors === "none" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permVendors === "none" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Sembunyikan</span>
                        </label>
                        {/* Bisa Lihat */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permVendors"
                            checked={permVendors === "view"}
                            onChange={() => setPermVendors("view")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permVendors === "view" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permVendors === "view" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permVendors === "view" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Lihat</span>
                        </label>
                        {/* Bisa Edit */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permVendors"
                            checked={permVendors === "edit"}
                            onChange={() => setPermVendors("edit")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permVendors === "edit" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permVendors === "edit" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permVendors === "edit" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Edit</span>
                        </label>
                      </div>
                    </div>

                    {/* 3. Daftar Tamu (RSVP) */}
                    <div className="bg-white p-3 rounded-lg border border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-[11px] font-bold text-gray-700 flex items-center gap-1">👥 Daftar Tamu (RSVP)</span>
                      <div className="flex flex-wrap items-center gap-3">
                        {/* Sembunyikan */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permGuests"
                            checked={permGuests === "none"}
                            onChange={() => setPermGuests("none")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permGuests === "none" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permGuests === "none" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permGuests === "none" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Sembunyikan</span>
                        </label>
                        {/* Bisa Lihat */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permGuests"
                            checked={permGuests === "view"}
                            onChange={() => setPermGuests("view")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permGuests === "view" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permGuests === "view" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permGuests === "view" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Lihat</span>
                        </label>
                        {/* Bisa Edit */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permGuests"
                            checked={permGuests === "edit"}
                            onChange={() => setPermGuests("edit")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permGuests === "edit" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permGuests === "edit" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permGuests === "edit" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Edit</span>
                        </label>
                      </div>
                    </div>

                    {/* 4. Berkas KUA */}
                    <div className="bg-white p-3 rounded-lg border border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-[11px] font-bold text-gray-700 flex items-center gap-1">📄 Berkas KUA & Enkripsi</span>
                      <div className="flex flex-wrap items-center gap-3">
                        {/* Sembunyikan */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permKua"
                            checked={permKua === "none"}
                            onChange={() => setPermKua("none")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permKua === "none" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permKua === "none" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permKua === "none" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Sembunyikan</span>
                        </label>
                        {/* Bisa Lihat */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permKua"
                            checked={permKua === "view"}
                            onChange={() => setPermKua("view")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permKua === "view" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permKua === "view" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permKua === "view" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Lihat</span>
                        </label>
                        {/* Bisa Edit */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permKua"
                            checked={permKua === "edit"}
                            onChange={() => setPermKua("edit")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permKua === "edit" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permKua === "edit" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permKua === "edit" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Edit</span>
                        </label>
                      </div>
                    </div>

                    {/* 5. Kolaborasi & Sync */}
                    <div className="bg-white p-3 rounded-lg border border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-[11px] font-bold text-gray-700 flex items-center gap-1">🔗 Pasangan & Sync</span>
                      <div className="flex flex-wrap items-center gap-3">
                        {/* Sembunyikan */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permCollaboration"
                            checked={permCollaboration === "none"}
                            onChange={() => setPermCollaboration("none")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permCollaboration === "none" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permCollaboration === "none" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permCollaboration === "none" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Sembunyikan</span>
                        </label>
                        {/* Bisa Lihat */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permCollaboration"
                            checked={permCollaboration === "view"}
                            onChange={() => setPermCollaboration("view")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permCollaboration === "view" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permCollaboration === "view" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permCollaboration === "view" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Lihat</span>
                        </label>
                        {/* Bisa Edit */}
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="permCollaboration"
                            checked={permCollaboration === "edit"}
                            onChange={() => setPermCollaboration("edit")}
                            className="sr-only"
                          />
                          <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                            permCollaboration === "edit" 
                              ? "border-rose-500 bg-rose-500 text-white" 
                              : "border-gray-300 bg-white"
                          }`}>
                            {permCollaboration === "edit" && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className={`text-[11px] ${permCollaboration === "edit" ? "text-rose-600 font-bold" : "text-gray-500"}`}>Bisa Edit</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  {editingRoleId && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-xs px-4 py-2 rounded-xl transition"
                    >
                      Batal
                    </button>
                  )}
                  <button
                    type="submit"
                    className={`${editingRoleId ? "bg-amber-500 hover:bg-amber-600" : "bg-rose-500 hover:bg-rose-600"} text-white font-bold text-xs px-5 py-2 rounded-xl transition shadow-xs flex items-center gap-1.5`}
                  >
                    {editingRoleId ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {editingRoleId ? "Perbarui PIN & Hak Akses" : "Simpan PIN & Hak Akses"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="bg-rose-50/40 p-3 rounded-lg text-rose-800 text-xs font-semibold">
                ℹ️ Hanya Mempelai Utama (Admin) yang dapat membuat, mengubah, atau menghapus PIN Login & hak akses.
              </div>
            )}
          </div>

          {/* Right Column: Daftar PIN Login Aktif Table */}
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            <h4 className="text-xs font-bold text-gray-700 flex items-center gap-1.5 sticky top-0 bg-white py-1.5 z-10">
              <Users className="w-4 h-4 text-rose-500" /> Daftar PIN Login Aktif ({roles.length + 1})
            </h4>

            <div className="overflow-x-auto border border-gray-100 rounded-xl">
              <table className="min-w-full divide-y divide-gray-100 text-left text-xs text-gray-600">
                <thead className="bg-slate-50 text-[10px] font-mono uppercase text-gray-400 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3">Nama Identitas / Role</th>
                    <th className="px-4 py-3 text-center">PIN Login</th>
                    <th className="px-4 py-3">Akses Dashboard</th>
                    <th className="px-4 py-3">Akses Vendor</th>
                    <th className="px-4 py-3">Akses Tamu (RSVP)</th>
                    <th className="px-4 py-3">Akses KUA</th>
                    <th className="px-4 py-3">Akses Pasangan/Sync</th>
                    {isOwner && !isReadOnly && <th className="px-4 py-3 text-center">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {/* 1. Main Admin (Default always present) */}
                  <tr className="bg-rose-50/20 font-medium">
                    <td className="px-4 py-3.5">
                      <span className="flex items-center gap-1.5 text-gray-900 font-bold">
                        👑 Mempelai Utama (Admin)
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-rose-600 bg-rose-50/10">
                      {weddingId === "anditias" ? "123456" : "••••••"}
                    </td>
                    <td className="px-4 py-3.5">{renderPermissionBadge("edit")}</td>
                    <td className="px-4 py-3.5">{renderPermissionBadge("edit")}</td>
                    <td className="px-4 py-3.5">{renderPermissionBadge("edit")}</td>
                    <td className="px-4 py-3.5">{renderPermissionBadge("edit")}</td>
                    <td className="px-4 py-3.5">{renderPermissionBadge("edit")}</td>
                    {isOwner && !isReadOnly && (
                      <td className="px-4 py-3.5 text-center text-gray-400 text-[10px] italic">
                        Bawaan
                      </td>
                    )}
                  </tr>

                  {/* 2. Custom Roles list */}
                  {roles.length === 0 ? (
                    <tr>
                      <td colSpan={isOwner && !isReadOnly ? 8 : 7} className="px-4 py-8 text-center text-gray-400 text-xs italic">
                        Belum ada sub-PIN login atau hak akses custom yang dibuat. Hubungi keluarga atau panitia Anda jika ingin memberikan akses mandiri.
                      </td>
                    </tr>
                  ) : (
                    roles.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3.5 text-gray-800 font-medium">{r.name}</td>
                        <td className="px-4 py-3.5 text-center font-mono font-bold text-gray-700 bg-slate-50/40">{r.pin}</td>
                        <td className="px-4 py-3.5">{renderPermissionBadge(r.permissions.dashboard)}</td>
                        <td className="px-4 py-3.5">{renderPermissionBadge(r.permissions.vendors)}</td>
                        <td className="px-4 py-3.5">{renderPermissionBadge(r.permissions.guests)}</td>
                        <td className="px-4 py-3.5">{renderPermissionBadge(r.permissions.kua)}</td>
                        <td className="px-4 py-3.5">{renderPermissionBadge(r.permissions.collaboration)}</td>
                        {isOwner && !isReadOnly && (
                          <td className="px-4 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => onPreviewRole?.(r)}
                                className="p-1 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded transition"
                                title="Preview / Simulasi"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleStartEdit(r)}
                                className="p-1 text-amber-500 hover:text-amber-700 hover:bg-amber-50 rounded transition"
                                title="Edit PIN & Izin"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteRole(r.id)}
                                className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                                title="Hapus PIN Akses"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Collaboration Status bar */}
      <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wifi className="w-4 h-4 text-emerald-500 animate-pulse" />
          <span className="text-xs text-emerald-800 font-semibold">Koneksi Cloud Real-Time Sinkron</span>
        </div>
        <div className="flex items-center gap-1">
          <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
          <span className="text-[10px] text-emerald-700 font-mono">Aktif: {userRole} ({weddingId ? weddingId.substring(0, 8) + "..." : "Offline"})</span>
        </div>
      </div>
    </div>
  );
}
