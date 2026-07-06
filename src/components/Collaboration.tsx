import React, { useState } from "react";
import { 
  Users, 
  Copy, 
  Check, 
  Send, 
  Heart, 
  Wifi, 
  Smartphone,
  Share2
} from "lucide-react";

interface CollaborationProps {
  weddingId: string;
  partnerEmail: string;
  ownerEmail: string;
  userEmail: string;
  onUpdatePartnerEmail: (email: string) => void;
  onJoinWeddingId: (id: string) => void;
  onCreateNewWedding: () => void;
}

export default function Collaboration({
  weddingId,
  partnerEmail,
  ownerEmail,
  userEmail,
  onUpdatePartnerEmail,
  onJoinWeddingId,
  onCreateNewWedding
}: CollaborationProps) {
  const [copied, setCopied] = useState(false);
  const [partnerInput, setPartnerInput] = useState(partnerEmail);
  const [joinInput, setJoinInput] = useState("");
  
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

  const isOwner = userEmail === ownerEmail;

  return (
    <div id="collaboration-section" className="space-y-6">
      {/* Upper info card */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Heart className="w-5 h-5 text-rose-500 fill-rose-500 animate-pulse" />
          <h2 className="text-lg font-semibold text-gray-800">Kolaborasi Real-Time Pasangan (Bride & Groom)</h2>
        </div>
        <p className="text-sm text-gray-500">
          Undang pasangan Anda untuk merencanakan pernikahan bersama. Semua perubahan anggaran, daftar tamu, vendor, dan dokumen KUA akan disinkronisasikan secara instan lintas perangkat.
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
                placeholder="email.pasangan@gmail.com"
                className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                value={partnerInput}
                onChange={e => setPartnerInput(e.target.value)}
              />
              <button
                type="submit"
                className="bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs px-4 py-2 rounded-lg transition flex items-center gap-1"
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
                placeholder="Masukkan Kode Pernikahan Pasangan..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-rose-400 bg-white"
                value={joinInput}
                onChange={e => setJoinInput(e.target.value)}
              />
              <button
                type="submit"
                className="w-full bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs py-2 rounded-lg transition"
              >
                Gabung Rencana Pasangan
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-gray-100 mt-4 text-center">
            <p className="text-xs text-gray-500">Atau ingin memisahkan rencana dan membuat yang baru?</p>
            <button
              onClick={onCreateNewWedding}
              className="mt-2 text-xs font-semibold text-rose-500 hover:underline"
            >
              Buat Rencana Pernikahan Baru
            </button>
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
          <span className="text-[10px] text-emerald-700 font-mono">ID Aktif: {weddingId ? weddingId.substring(0, 8) + "..." : "Offline"}</span>
        </div>
      </div>
    </div>
  );
}
