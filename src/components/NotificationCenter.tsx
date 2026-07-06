import React from "react";
import { 
  Bell, 
  Check, 
  Clock, 
  DollarSign, 
  FileText, 
  Trash2 
} from "lucide-react";
import { NotificationItem } from "../types";

interface NotificationCenterProps {
  notifications: NotificationItem[];
  onMarkAsRead: (id: string) => void;
  onClearAll: () => void;
}

export default function NotificationCenter({
  notifications,
  onMarkAsRead,
  onClearAll
}: NotificationCenterProps) {
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div id="notifications-section" className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Bell className="w-5 h-5 text-rose-500" />
            Pusat Notifikasi & Alarm Pengingat Pernikahan
          </h2>
          <p className="text-sm text-gray-500">
            Dapatkan pembaruan langsung tentang tenggat waktu pembayaran cicilan vendor, status berkas pendaftaran KUA, dan progres koordinasi secara instan.
          </p>
        </div>
        {notifications.length > 0 && (
          <button
            onClick={onClearAll}
            className="text-xs text-rose-500 hover:underline shrink-0"
          >
            Bersihkan Semua
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden divide-y divide-gray-100">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            Belum ada notifikasi atau pengingat aktif. Sistem akan mengingatkan Anda secara otomatis saat mendekati jatuh tempo pembayaran.
          </div>
        ) : (
          notifications.map(notif => (
            <div 
              key={notif.id} 
              className={`p-4 flex items-start gap-3 transition ${notif.read ? "bg-white" : "bg-rose-50/20"}`}
            >
              {/* Left icon wrapper */}
              <div className="p-2 rounded-lg bg-gray-50 flex items-center justify-center shrink-0">
                {notif.type === "payment" && <DollarSign className="w-4 h-4 text-amber-500" />}
                {notif.type === "vendor" && <Clock className="w-4 h-4 text-blue-500" />}
                {notif.type === "document" && <FileText className="w-4 h-4 text-purple-500" />}
                {notif.type === "system" && <Bell className="w-4 h-4 text-rose-500" />}
              </div>

              {/* Message */}
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-4">
                  <h4 className={`text-sm ${notif.read ? "text-gray-700" : "font-bold text-gray-900"}`}>{notif.title}</h4>
                  <span className="text-[10px] text-gray-400 font-mono shrink-0">{notif.createdAt}</span>
                </div>
                <p className="text-xs text-gray-500 font-sans leading-relaxed">{notif.message}</p>
              </div>

              {/* Action buttons */}
              {!notif.read && (
                <button
                  onClick={() => onMarkAsRead(notif.id)}
                  className="p-1 rounded-full text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition"
                  title="Tandai Sudah Dibaca"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
