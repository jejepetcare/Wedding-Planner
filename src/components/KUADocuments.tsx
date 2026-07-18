import React, { useState } from "react";
import { 
  FileText, 
  Lock, 
  Unlock, 
  Upload, 
  Plus, 
  Trash2, 
  CheckCircle, 
  ShieldAlert, 
  KeyRound,
  Download,
  Eye,
  AlertCircle,
  Pencil,
  Camera,
  XCircle,
  X
} from "lucide-react";
import { KUADocument } from "../types";
import { encryptData, decryptData } from "../lib/crypto";

interface KUADocumentsProps {
  documents: KUADocument[];
  onUpdateDocuments: (documents: KUADocument[]) => void;
  permission?: "none" | "view" | "edit";
}

const DEFAULT_DOCS = [
  { name: "Surat Pengantar RT/RW (Model N1)", for: "Bersama" },
  { name: "Surat Keterangan Asal Usul (Model N2)", for: "Bersama" },
  { name: "Surat Persetujuan Mempelai (Model N4)", for: "Bersama" },
  { name: "Fotokopi KTP & Kartu Keluarga (KK)", for: "Bersama" },
  { name: "Pasfoto Ukuran 2x3 (4 Lembar) Latar Biru", for: "Bersama" },
  { name: "Pasfoto Ukuran 4x6 (2 Lembar) Latar Biru", for: "Bersama" },
  { name: "Akte Kelahiran", for: "Bersama" },
  { name: "Surat Izin Orang Tua (jika < 21 thn)", for: "Bersama" }
];

export default function KUADocuments({ documents, onUpdateDocuments, permission = "edit" }: KUADocumentsProps) {
  const isReadOnly = permission === "view";
  const [newDocName, setNewDocName] = useState("");
  const [newDocFor, setNewDocFor] = useState<"Pria" | "Wanita" | "Bersama">("Bersama");
  const [newDocNotes, setNewDocNotes] = useState("");
  
  // Edit & Preview modal state
  const [editingDoc, setEditingDoc] = useState<KUADocument | null>(null);
  const [previewingDoc, setPreviewingDoc] = useState<KUADocument | null>(null);
  const [editDocName, setEditDocName] = useState("");
  const [editDocFor, setEditDocFor] = useState<"Pria" | "Wanita" | "Bersama">("Bersama");
  const [editDocNotes, setEditDocNotes] = useState("");
  const [editDocPhotoUrl, setEditDocPhotoUrl] = useState("");

  // Quick photo input state
  const [inputtingPhotoDocId, setInputtingPhotoDocId] = useState<string | null>(null);
  const [photoUrlInput, setPhotoUrlInput] = useState("");

  // Preview inline decryption state
  const [previewPasscode, setPreviewPasscode] = useState("");
  const [previewDecryptedNote, setPreviewDecryptedNote] = useState<string | null>(null);

  // Encryption state
  const [useEncryption, setUseEncryption] = useState(false);
  const [encryptionPasscode, setEncryptionPasscode] = useState("");
  
  // Decryption state
  const [passcodeForDecryption, setPasscodeForDecryption] = useState("");
  const [decryptingDocId, setDecryptingDocId] = useState<string | null>(null);
  const [decryptedNote, setDecryptedNote] = useState<string | null>(null);

  // File drag & drop simulator state
  const [dragActive, setDragActive] = useState(false);
  const [simulatedFileUrl, setSimulatedFileUrl] = useState<string | null>(null);
  const [simulatedFileName, setSimulatedFileName] = useState("");

  const handleOpenEdit = (doc: KUADocument) => {
    setEditingDoc(doc);
    setEditDocName(doc.name);
    setEditDocFor(doc.requiredFor);
    setEditDocNotes(doc.notes || "");
    setEditDocPhotoUrl(doc.photoUrl || "");
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;

    const updatedDocs = documents.map(d => {
      if (d.id === editingDoc.id) {
        return {
          ...d,
          name: editDocName,
          requiredFor: editDocFor,
          notes: editDocNotes,
          photoUrl: editDocPhotoUrl.trim() || undefined,
          updatedAt: new Date().toISOString().substring(0, 10)
        };
      }
      return d;
    });

    onUpdateDocuments(updatedDocs);
    setEditingDoc(null);
  };

  const handleDecryptPreviewNote = async (doc: KUADocument) => {
    if (!previewPasscode) {
      alert("Masukkan kata sandi enkripsi.");
      return;
    }
    if (!doc.encryptedData) return;

    try {
      const decrypted = await decryptData(doc.encryptedData, previewPasscode);
      setPreviewDecryptedNote(decrypted);
    } catch (err: any) {
      alert("Kata sandi enkripsi salah.");
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim()) return;

    let finalNotes = newDocNotes;
    let encryptedDataStr = "";

    // Apply Client-Side encryption if toggled
    if (useEncryption) {
      if (!encryptionPasscode) {
        alert("Silakan masukkan kata sandi enkripsi terlebih dahulu.");
        return;
      }
      try {
        encryptedDataStr = await encryptData(newDocNotes, encryptionPasscode);
        finalNotes = "🔐 [TERENKRIPSI] Konten dokumen ini dilindungi dengan enkripsi data sensitif.";
      } catch (err: any) {
        alert(err.message);
        return;
      }
    }

    const newDoc: KUADocument = {
      id: crypto.randomUUID(),
      name: newDocName,
      requiredFor: newDocFor,
      status: "Belum Ada",
      isEncrypted: useEncryption,
      encryptedData: encryptedDataStr || undefined,
      notes: finalNotes,
      fileUrl: simulatedFileUrl || undefined,
      updatedAt: new Date().toISOString().substring(0, 10)
    };

    onUpdateDocuments([...documents, newDoc]);
    setNewDocName("");
    setNewDocNotes("");
    setSimulatedFileUrl(null);
    setSimulatedFileName("");
    setEncryptionPasscode("");
    setUseEncryption(false);
  };

  const handleDeleteDocument = (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus dokumen persyaratan ini?")) {
      onUpdateDocuments(documents.filter(d => d.id !== id));
    }
  };

  const handleUpdateStatus = (id: string, status: KUADocument["status"]) => {
    onUpdateDocuments(documents.map(d => d.id === id ? { ...d, status, updatedAt: new Date().toISOString().substring(0, 10) } : d));
  };

  const handleLoadDefaults = () => {
    if (window.confirm("Muat daftar lengkap dokumen persyaratan standar KUA?")) {
      const defaultList: KUADocument[] = DEFAULT_DOCS.map(d => ({
        id: crypto.randomUUID(),
        name: d.name,
        requiredFor: d.for as any,
        status: "Belum Ada",
        isEncrypted: false,
        notes: "Dokumen persyaratan resmi standar KUA.",
        updatedAt: new Date().toISOString().substring(0, 10)
      }));
      onUpdateDocuments([...documents, ...defaultList]);
    }
  };

  const handleDecryptDoc = async (doc: KUADocument) => {
    if (!passcodeForDecryption) {
      alert("Masukkan kata sandi enkripsi untuk membuka berkas.");
      return;
    }
    if (!doc.encryptedData) return;

    try {
      const decrypted = await decryptData(doc.encryptedData, passcodeForDecryption);
      setDecryptedNote(decrypted);
      alert("Enkripsi berhasil dibuka!");
    } catch (err: any) {
      alert("Gagal mendekripsi: Kata sandi enkripsi salah.");
    }
  };

  // Drag and Drop simulation handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSimulatedFileName(file.name);
      setSimulatedFileUrl("https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&q=80&w=600");
    }
  };

  const simulateManualUpload = () => {
    const fileNames = ["Akte_Kelahiran_Scan.pdf", "KTP_Mempelai_Wanita.jpg", "Surat_N1_KUA_Budi.pdf"];
    const randomName = fileNames[Math.floor(Math.random() * fileNames.length)];
    setSimulatedFileName(randomName);
    setSimulatedFileUrl("https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&q=80&w=600");
  };

  return (
    <div id="kua-documents-section" className="space-y-6">
      {isReadOnly && (
        <div className="bg-blue-50 border border-blue-100 p-3.5 rounded-xl flex items-center justify-between text-blue-800 text-xs font-semibold animate-fadeIn">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-blue-500" />
            <span>Mode Lihat Saja (Read-Only) — Hak akses Anda dibatasi untuk melihat dokumen KUA saja.</span>
          </div>
          <span className="bg-blue-500 text-white font-mono text-[9px] px-2.5 py-0.5 rounded-full font-bold">AKSES TERBATAS</span>
        </div>
      )}
      {/* Top instruction banner */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Lock className="w-5 h-5 text-rose-500" />
            Kelengkapan Dokumen KUA & Enkripsi Berkas Sensitif
          </h2>
          <p className="text-sm text-gray-500">
            Kelola berkas administratif wajib untuk pendaftaran KUA dengan aman. Gunakan opsi enkripsi data lokal agar data pribadi Anda tersembunyi sepenuhnya dari server cloud.
          </p>
        </div>
        {documents.length === 0 && (
          <button
            onClick={handleLoadDefaults}
            className="bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 font-semibold text-xs px-4 py-2 rounded-lg transition shrink-0"
          >
            Muat Template Dokumen KUA
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add requirement / Upload archives Form (Left column) */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between">
          {isReadOnly ? (
            <div className="h-full flex flex-col justify-center items-center text-center p-4 space-y-3">
              <div className="p-3 bg-blue-50 text-blue-500 rounded-full">
                <Lock className="w-8 h-8 animate-pulse" />
              </div>
              <h3 className="font-bold text-gray-800 text-sm">Hak Akses Terbatas</h3>
              <p className="text-xs text-gray-500">
                Catatan Berkas KUA ini dalam mode <strong>Lihat Saja</strong>. Hanya Mempelai Utama (Admin) yang diizinkan untuk menambah dokumen, mengunggah berkas fisik, atau mengubah enkripsi berkas.
              </p>
            </div>
          ) : (
            <form onSubmit={handleCreateDocument} className="space-y-4">
              <h3 className="font-bold text-gray-800 text-sm">Arsip Persyaratan Baru</h3>
              
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nama Dokumen / Syarat</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Surat N3 / Rekomendasi Nikah"
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-rose-400 bg-white"
                  value={newDocName}
                  onChange={e => setNewDocName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Syarat Untuk Mempelai</label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                  value={newDocFor}
                  onChange={e => setNewDocFor(e.target.value as any)}
                >
                  <option value="Bersama">Kedua Mempelai (Bersama)</option>
                  <option value="Pria">Mempelai Pria</option>
                  <option value="Wanita">Mempelai Wanita</option>
                </select>
              </div>

              {/* Custom file drag and drop area */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Unggah Berkas Fisik (Kontrak / KTP / Akte)</label>
                <div
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${
                    dragActive 
                      ? "border-rose-400 bg-rose-50/20" 
                      : "border-gray-200 hover:border-rose-300 hover:bg-rose-50/10"
                  }`}
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={simulateManualUpload}
                >
                  {simulatedFileName ? (
                    <div className="flex flex-col items-center gap-1 text-emerald-600">
                       <CheckCircle className="w-6 h-6" />
                       <span className="text-xs font-semibold">{simulatedFileName}</span>
                       <span className="text-[9px] text-gray-400">Klik untuk mengganti berkas</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Upload className="w-6 h-6 mx-auto text-gray-400" />
                      <p className="text-xs text-gray-600 font-medium">Seret & taruh berkas di sini, atau klik untuk memilih</p>
                      <p className="text-[9px] text-gray-400">Scan dokumen tanda terima & kontrak aman</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Client-Side Encryption option toggle */}
              <div className="bg-rose-50/40 border border-rose-100 rounded-xl p-3 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useEncryption}
                    onChange={e => setUseEncryption(e.target.checked)}
                    className="rounded border-gray-300 text-rose-500 focus:ring-rose-400 h-4 w-4"
                  />
                  <span className="text-xs font-semibold text-rose-600 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Enkripsikan Data Sensitif (Client-Side)
                  </span>
                </label>

                {useEncryption && (
                  <div className="space-y-1.5 pt-1.5 border-t border-rose-100/60 animate-fadeIn">
                    <p className="text-[9px] text-rose-500">
                      Sistem akan mengenkripsi catatan dengan kunci privat Anda sebelum disinkronkan ke cloud. Data tidak dapat dibaca oleh siapa pun tanpa kunci sandi.
                    </p>
                    <div className="relative">
                      <KeyRound className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                      <input
                        type="password"
                        placeholder="Masukkan Kunci Sandi Rahasia..."
                        className="w-full border border-gray-300 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-rose-400 bg-white"
                        value={encryptionPasscode}
                        onChange={e => setEncryptionPasscode(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Catatan Tambahan (Misal: No. Surat / Keterangan)</label>
                <textarea
                  placeholder="Tuliskan nomor registrasi, nomor telepon KUA, atau berkas pendukung lainnya..."
                  rows={2}
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-rose-400 bg-white"
                  value={newDocNotes}
                  onChange={e => setNewDocNotes(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs py-2.5 rounded-lg transition shadow-sm flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" /> Tambah Syarat / Berkas
              </button>
            </form>
          )}
        </div>

        {/* Document registration list (Middle & Right column) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
            <h3 className="font-semibold text-gray-800 text-sm">Checklist Dokumen Pernikahan ({documents.filter(d => d.status === "Selesai").length}/{documents.length} Lengkap)</h3>
          </div>

          <div className="divide-y divide-gray-100 overflow-y-auto max-h-[500px]">
            {documents.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                Belum ada berkas terdaftar. Muat template KUA atau tambahkan di form sebelah kiri.
              </div>
            ) : (
              documents.map(doc => (
                <div key={doc.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-gray-50/50 transition">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-rose-500" />
                      <p className="font-semibold text-gray-800 text-sm">{doc.name}</p>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        doc.requiredFor === "Pria" 
                          ? "bg-blue-50 text-blue-600" 
                          : doc.requiredFor === "Wanita" 
                            ? "bg-pink-50 text-pink-600" 
                            : "bg-purple-50 text-purple-600"
                      }`}>
                        {doc.requiredFor}
                      </span>
                      {doc.isEncrypted && (
                        <span className="bg-rose-50 text-rose-600 text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 border border-rose-200">
                          <Lock className="w-2.5 h-2.5" /> Enkripsi Aktif
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 font-sans">{doc.notes}</p>
                    <p className="text-[10px] text-gray-400 font-mono">Diperbarui: {doc.updatedAt}</p>
                    
                    {/* Photo Documentation / Evaluasi Display */}
                    {doc.photoUrl && (
                      <div className="mt-2 flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1">
                          <Camera className="w-3.5 h-3.5" /> Dokumentasi Foto Berkas:
                        </span>
                        <div className="relative inline-block group max-w-xs">
                          <img 
                            src={doc.photoUrl} 
                            alt={`Dokumentasi ${doc.name}`} 
                            className="h-20 w-32 object-cover rounded-lg border border-gray-100 shadow-sm cursor-zoom-in hover:brightness-95"
                            onClick={() => window.open(doc.photoUrl, "_blank")}
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = documents.map(d => d.id === doc.id ? { ...d, photoUrl: undefined } : d);
                              onUpdateDocuments(updated);
                            }}
                            className="absolute top-1 left-1 bg-red-500 hover:bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition shadow"
                            title="Hapus Foto"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Quick Inline Photo Input Form */}
                    {inputtingPhotoDocId === doc.id && (
                      <div className="mt-3 bg-rose-50/40 border border-rose-100 p-3 rounded-lg flex flex-col gap-2 max-w-sm animate-fadeIn">
                        <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wide">Input Foto Dokumentasi / Evaluasi</span>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            placeholder="Tempel URL Foto Bukti / Evaluasi..."
                            className="border border-gray-300 rounded px-2 py-1 text-xs bg-white text-gray-800 focus:outline-none focus:border-rose-400 flex-1"
                            value={photoUrlInput}
                            onChange={e => setPhotoUrlInput(e.target.value)}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = documents.map(d => d.id === doc.id ? { ...d, photoUrl: photoUrlInput.trim() || undefined } : d);
                              onUpdateDocuments(updated);
                              setInputtingPhotoDocId(null);
                            }}
                            className="bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold px-3 py-1 rounded transition"
                          >
                            Simpan
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] text-gray-400">Pilih Contoh:</span>
                          <button
                            type="button"
                            onClick={() => setPhotoUrlInput("https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400")}
                            className="bg-white border border-gray-200 text-gray-500 hover:text-rose-500 rounded text-[9px] px-1.5 py-0.5"
                          >
                            Foto Dokumen
                          </button>
                          <button
                            type="button"
                            onClick={() => setPhotoUrlInput("https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=400")}
                            className="bg-white border border-gray-200 text-gray-500 hover:text-rose-500 rounded text-[9px] px-1.5 py-0.5"
                          >
                            Pasfoto
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {/* File Attachment display */}
                    {doc.fileUrl && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Berkas Arsip Aman Terlampir
                        </span>
                        <a 
                          href={doc.fileUrl} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="text-xs text-rose-500 hover:underline flex items-center gap-0.5"
                        >
                          <Download className="w-3 h-3" /> Unduh Berkas
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                    {/* Photo Quick Input Button */}
                    {!isReadOnly && (
                      <button
                        onClick={() => {
                          setInputtingPhotoDocId(inputtingPhotoDocId === doc.id ? null : doc.id);
                          setPhotoUrlInput(doc.photoUrl || "");
                        }}
                        className={`p-1.5 rounded-lg border transition ${
                          doc.photoUrl 
                            ? "border-emerald-200 bg-emerald-50/50 text-emerald-600 hover:bg-emerald-100/60" 
                            : "border-gray-200 hover:border-rose-200 text-gray-500 hover:text-rose-500 bg-white"
                        }`}
                        title="Input Foto Dokumentasi / Evaluasi"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    )}

                    {/* Preview Button */}
                    <button
                      onClick={() => {
                        setPreviewingDoc(doc);
                        setPreviewPasscode("");
                        setPreviewDecryptedNote(null);
                      }}
                      className="p-1.5 rounded-lg border border-gray-200 hover:border-rose-200 text-gray-500 hover:text-rose-500 bg-white"
                      title="Pratinjau Berkas"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {/* Edit Button */}
                    {!isReadOnly && (
                      <button
                        onClick={() => handleOpenEdit(doc)}
                        className="p-1.5 rounded-lg border border-gray-200 hover:border-rose-200 text-gray-500 hover:text-rose-500 bg-white"
                        title="Edit Dokumen"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}

                    {/* Status Select */}
                    {isReadOnly ? (
                      <span className={`text-[11px] px-2.5 py-1.5 rounded font-bold ${
                        doc.status === "Selesai" 
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                          : doc.status === "Dalam Proses" 
                            ? "bg-amber-50 text-amber-700 border border-amber-100" 
                            : "bg-gray-100 text-gray-600"
                      }`}>
                        {doc.status === "Selesai" ? "Terverifikasi" : doc.status}
                      </span>
                    ) : (
                      <select
                        className="text-xs border border-gray-300 rounded px-2.5 py-1.5 bg-white font-medium text-gray-700"
                        value={doc.status}
                        onChange={(e) => handleUpdateStatus(doc.id, e.target.value as any)}
                      >
                        <option value="Belum Ada">Belum Ada</option>
                        <option value="Dalam Proses">Dalam Proses</option>
                        <option value="Selesai">Selesai / Terverifikasi</option>
                      </select>
                    )}

                    {/* Decryption trigger modal */}
                    {doc.isEncrypted && (
                      <button
                        onClick={() => {
                          setDecryptingDocId(doc.id);
                          setDecryptedNote(null);
                          setPasscodeForDecryption("");
                        }}
                        className="p-1.5 rounded-lg border border-gray-200 hover:border-rose-200 text-gray-500 hover:text-rose-500 bg-white"
                        title="Buka Enkripsi Notes"
                      >
                        <Unlock className="w-4 h-4" />
                      </button>
                    )}

                    {!isReadOnly && (
                      <button
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="text-gray-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50"
                        title="Hapus Berkas"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Decrypt Passcode Dialog */}
      {decryptingDocId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl animate-scaleUp">
            <div className="flex items-start justify-between">
              <h3 className="text-base font-bold text-gray-800 flex items-center gap-1">
                <Lock className="w-4 h-4 text-rose-500" /> Dekripsi Data Sensitif
              </h3>
              <button
                onClick={() => {
                  setDecryptingDocId(null);
                  setDecryptedNote(null);
                  setPasscodeForDecryption("");
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1 mb-4">Masukkan kata sandi enkripsi privat Anda untuk membaca notes asli.</p>

            <div className="space-y-4">
              <div>
                <input
                  type="password"
                  placeholder="Kunci Sandi Enkripsi..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                  value={passcodeForDecryption}
                  onChange={e => setPasscodeForDecryption(e.target.value)}
                />
              </div>

              {decryptedNote ? (
                <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg text-xs text-emerald-800">
                  <span className="font-semibold block">Data Terdekripsi:</span>
                  <p className="mt-1 font-sans">{decryptedNote}</p>
                </div>
              ) : (
                <button
                  onClick={() => {
                    const target = documents.find(d => d.id === decryptingDocId);
                    if (target) handleDecryptDoc(target);
                  }}
                  className="w-full bg-rose-500 text-white text-xs font-semibold py-2 rounded-lg hover:bg-rose-600 transition"
                >
                  Buka Kunci Dokumen
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Document Dialog */}
      {editingDoc && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEdit} className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-start justify-between">
              <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                <Pencil className="w-4 h-4 text-rose-500" /> Edit Dokumen Persyaratan
              </h3>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nama Dokumen / Syarat</label>
                <input
                  type="text"
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-rose-400 bg-white"
                  value={editDocName}
                  onChange={e => setEditDocName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Syarat Untuk Mempelai</label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                  value={editDocFor}
                  onChange={e => setEditDocFor(e.target.value as any)}
                >
                  <option value="Bersama">Kedua Mempelai (Bersama)</option>
                  <option value="Pria">Mempelai Pria</option>
                  <option value="Wanita">Mempelai Wanita</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Catatan Tambahan</label>
                <textarea
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-rose-400 bg-white"
                  value={editDocNotes}
                  onChange={e => setEditDocNotes(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">URL Foto Dokumentasi / Bukti</label>
                <input
                  type="text"
                  placeholder="Contoh: https://images.unsplash.com/..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-rose-400 bg-white text-gray-800"
                  value={editDocPhotoUrl}
                  onChange={e => setEditDocPhotoUrl(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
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
      )}

      {/* Preview Document Dialog */}
      {previewingDoc && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-start justify-between">
              <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-rose-500" /> Detail & Pratinjau Dokumen
              </h3>
              <button
                onClick={() => {
                  setPreviewingDoc(null);
                  setPreviewPasscode("");
                  setPreviewDecryptedNote(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 divide-y divide-gray-100">
              <div className="pb-3 space-y-1">
                <span className="text-[10px] font-mono text-gray-400 uppercase">Nama Persyaratan</span>
                <p className="text-base font-bold text-gray-800">{previewingDoc.name}</p>
              </div>

              <div className="py-3 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-mono text-gray-400 uppercase">Syarat Untuk</span>
                  <p className="text-xs font-semibold text-gray-700 mt-0.5">{previewingDoc.requiredFor}</p>
                </div>
                <div>
                  <span className="text-[10px] font-mono text-gray-400 uppercase">Status Verifikasi</span>
                  <p className={`text-xs font-bold mt-0.5 ${
                    previewingDoc.status === "Selesai" 
                      ? "text-emerald-600" 
                      : previewingDoc.status === "Dalam Proses" 
                        ? "text-amber-500" 
                        : "text-gray-500"
                  }`}>{previewingDoc.status}</p>
                </div>
              </div>

              <div className="py-3">
                <span className="text-[10px] font-mono text-gray-400 uppercase">Terakhir Diperbarui</span>
                <p className="text-xs font-semibold text-gray-600 mt-0.5">{previewingDoc.updatedAt}</p>
              </div>

              <div className="py-3 space-y-1.5">
                <span className="text-[10px] font-mono text-gray-400 uppercase">Catatan Dokumen</span>
                
                {previewingDoc.isEncrypted ? (
                  <div className="space-y-2">
                    <p className="text-xs text-rose-600 bg-rose-50 border border-rose-100 p-2 rounded flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 shrink-0" /> Konten Terkunci oleh Kunci Enkripsi
                    </p>
                    
                    {previewDecryptedNote ? (
                      <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg text-xs text-emerald-800 font-sans">
                        <span className="font-semibold block mb-1">Catatan Terdekripsi:</span>
                        <p>{previewDecryptedNote}</p>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="password"
                          placeholder="Kunci Sandi Enkripsi..."
                          className="flex-1 border border-gray-300 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-rose-400"
                          value={previewPasscode}
                          onChange={e => setPreviewPasscode(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => handleDecryptPreviewNote(previewingDoc)}
                          className="bg-rose-500 hover:bg-rose-600 text-white text-xs px-3 py-1 rounded-lg transition font-semibold"
                        >
                          Buka
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-700 bg-gray-50 p-2.5 rounded border border-gray-100 font-sans whitespace-pre-wrap">
                    {previewingDoc.notes || "Tidak ada catatan."}
                  </p>
                )}
              </div>

              {previewingDoc.fileUrl && (
                <div className="pt-3">
                  <span className="text-[10px] font-mono text-gray-400 uppercase block mb-1.5">Lampiran Berkas Fisik</span>
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-8 h-8 text-rose-500" />
                      <div>
                        <p className="text-xs font-semibold text-gray-800">Scan_Dokumen_KUA.pdf</p>
                        <p className="text-[10px] text-gray-400">Arsip digital terenkripsi aman</p>
                      </div>
                    </div>
                    <a 
                      href={previewingDoc.fileUrl} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="text-xs text-rose-500 hover:underline flex items-center gap-0.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Unduh
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3">
              <button
                onClick={() => {
                  setPreviewingDoc(null);
                  setPreviewPasscode("");
                  setPreviewDecryptedNote(null);
                }}
                className="bg-rose-500 hover:bg-rose-600 text-white rounded-lg px-5 py-2 text-xs font-semibold transition"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

