import React, { useState } from "react";
import { 
  CheckCircle, 
  MessageSquare, 
  Phone, 
  DollarSign, 
  Calendar, 
  Award,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Camera,
  Eye,
  X,
  FileDown
} from "lucide-react";
import { jsPDF } from "jspdf";
import { Vendor } from "../types";

interface SelectedVendorsProps {
  vendors: Vendor[];
  onUpdateVendors: (vendors: Vendor[]) => void;
  weddingDetails?: any;
}

const DEFAULT_TASKS = [
  "Uraikan rincian penawaran / invoice",
  "Uji coba awal (test food / fiting / portfolio check)",
  "Pembayaran uang muka (DP)",
  "Penyelarasan jadwal & technical meeting",
  "Pelunasan sisa tagihan kontrak",
  "Koordinasi di hari-H"
];

export default function SelectedVendors({ vendors, onUpdateVendors, weddingDetails }: SelectedVendorsProps) {
  const [expandedVendorId, setExpandedVendorId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [editingMapVendorId, setEditingMapVendorId] = useState<string | null>(null);
  const [tempLocationName, setTempLocationName] = useState("");

  const handleSaveLocation = (vendorId: string) => {
    const updated = vendors.map(v => {
      if (v.id === vendorId) {
        return {
          ...v,
          mapLocationName: tempLocationName
        };
      }
      return v;
    });
    onUpdateVendors(updated);
    setEditingMapVendorId(null);
    setTempLocationName("");
  };

  // Filter vendors that are marked as chosen
  const chosenVendors = vendors.filter(v => v.isChosen);

  // Format currency to IDR
  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0
    }).format(value);
  };

  // Helper: calculate total paid for a vendor
  const calculatePaid = (vendor: Vendor) => {
    if (vendor.payments && vendor.payments.length > 0) {
      return vendor.payments.reduce((acc, p) => acc + p.amount, 0);
    }
    // Alternate: count installments that are paid
    if (vendor.installments && vendor.installments.length > 0) {
      return vendor.installments
        .filter(i => i.status === "Lunas")
        .reduce((acc, i) => acc + i.amount, 0);
    }
    return 0;
  };

  // Toggle todo task for a vendor
  const handleToggleTask = (vendorId: string, task: string) => {
    const updated = vendors.map(v => {
      if (v.id === vendorId) {
        const currentList = v.todoChecklist || [];
        const newList = currentList.includes(task)
          ? currentList.filter(t => t !== task)
          : [...currentList, task];
        return { ...v, todoChecklist: newList };
      }
      return v;
    });
    onUpdateVendors(updated);
  };

  // Overall statistics for Selected Vendors
  const totalContractValue = chosenVendors.reduce((acc, v) => acc + v.price, 0);
  const totalPaidAmount = chosenVendors.reduce((acc, v) => acc + calculatePaid(v), 0);
  const totalOutstanding = totalContractValue - totalPaidAmount;
  const progressPercent = totalContractValue > 0 ? Math.round((totalPaidAmount / totalContractValue) * 100) : 0;

  // Custom polished PDF generation
  const handleExportPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");
    
    // Page dimensions
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2); // 180mm
    
    let y = 22;
    let pageNum = 1;
    
    // Helper to check page overflow and add new page
    const checkOverflow = (heightNeeded: number) => {
      if (y + heightNeeded > 265) {
        doc.addPage();
        pageNum++;
        y = 25;
        // draw decorative line at top
        doc.setFillColor(244, 63, 94); // rose-500
        doc.rect(0, 0, pageWidth, 4, "F");
        return true;
      }
      return false;
    };

    // Draw top decorative line on page 1
    doc.setFillColor(244, 63, 94); // rose-500
    doc.rect(0, 0, pageWidth, 4, "F");

    // Header Title
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(225, 29, 72); // rose-600
    doc.text("LAPORAN VENDOR TERPILIH", margin, y);
    y += 8;

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(75, 85, 99); // gray-600
    doc.text("Rencana Pernikahan Kita - Perencana Pernikahan Modern", margin, y);
    
    // Draw thin line divider
    y += 5;
    doc.setDrawColor(229, 231, 235); // border gray
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + contentWidth, y);
    y += 8;

    // Wedding Info & Date Panel
    doc.setFillColor(254, 242, 242); // rose-50
    doc.rect(margin, y, contentWidth, 24, "F");
    doc.setDrawColor(251, 207, 232); // pink-200
    doc.rect(margin, y, contentWidth, 24, "S");

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(225, 29, 72); // rose-600
    
    const brideName = weddingDetails?.ownerName || "Mempelai Wanita";
    const groomName = weddingDetails?.partnerName || "Mempelai Pria";
    const coupleText = `${brideName} & ${groomName}`;
    
    doc.text(`Pasangan Pernikahan:`, margin + 5, y + 6);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(31, 41, 55); // gray-900
    doc.text(coupleText, margin + 5, y + 11);

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(225, 29, 72); // rose-600
    doc.text(`Tanggal Pernikahan:`, margin + 95, y + 6);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(31, 41, 55);
    
    const weddingDateRaw = weddingDetails?.weddingDate || "Belum ditentukan";
    let formattedWeddingDate = weddingDateRaw;
    try {
      if (weddingDateRaw && weddingDateRaw !== "Belum ditentukan") {
        const d = new Date(weddingDateRaw);
        formattedWeddingDate = d.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric"
        });
      }
    } catch(e) {}
    
    doc.text(formattedWeddingDate, margin + 95, y + 11);

    // Generation timestamp
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128); // gray-500
    const printDate = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }) + " WIB";
    doc.text(`Unduh Laporan: ${printDate}`, margin + 5, y + 20);
    
    y += 32;

    // Visual Financial Metrics Cards (3-Column layout)
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(31, 41, 55); // gray-900
    doc.text("Ringkasan Anggaran & Keuangan", margin, y);
    y += 6;

    const cardWidth = (contentWidth - 8) / 3; // ~57mm each
    
    // Card 1: Total Kontrak
    doc.setFillColor(240, 253, 244); // green-50
    doc.setDrawColor(187, 247, 208); // green-200
    doc.rect(margin, y, cardWidth, 20, "DF");
    
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(22, 101, 52); // green-800
    doc.text("TOTAL NILAI KONTRAK", margin + 4, y + 6);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text(formatRupiah(totalContractValue), margin + 4, y + 14);

    // Card 2: Telah Dibayar
    doc.setFillColor(239, 246, 255); // blue-50
    doc.setDrawColor(191, 219, 254); // blue-200
    doc.rect(margin + cardWidth + 4, y, cardWidth, 20, "DF");
    
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(30, 64, 175); // blue-800
    doc.text("TELAH TERBAYAR", margin + cardWidth + 8, y + 6);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text(formatRupiah(totalPaidAmount), margin + cardWidth + 8, y + 14);

    // Card 3: Sisa Tagihan
    doc.setFillColor(254, 242, 242); // red-50
    doc.setDrawColor(254, 202, 202); // red-200
    doc.rect(margin + (cardWidth * 2) + 8, y, cardWidth, 20, "DF");
    
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(153, 27, 27); // red-800
    doc.text("SISA TAGIHAN", margin + (cardWidth * 2) + 12, y + 6);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text(formatRupiah(totalOutstanding), margin + (cardWidth * 2) + 12, y + 14);

    y += 26;

    // Progress bar representation
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 81);
    doc.text(`Progres Keuangan Keseluruhan: ${progressPercent}% Lunas`, margin, y);
    y += 3;
    
    // Draw outer progress bar
    doc.setFillColor(243, 244, 246); // gray-100
    doc.rect(margin, y, contentWidth, 3.5, "F");
    
    // Draw filled portion
    if (progressPercent > 0) {
      doc.setFillColor(16, 185, 129); // emerald-500
      doc.rect(margin, y, (contentWidth * progressPercent) / 100, 3.5, "F");
    }
    
    y += 12;

    // Selected Vendors Section
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(31, 41, 55);
    doc.text(`Daftar Detail Vendor Terpilih (${chosenVendors.length})`, margin, y);
    
    y += 7;

    // Render individual vendors
    chosenVendors.forEach((vendor, index) => {
      // Check page overflow
      checkOverflow(62);

      // Draw vendor accent container card
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(229, 231, 235);
      doc.rect(margin, y, contentWidth, 54, "S");
      
      // Draw left border colored accent to make it look highly designed
      doc.setFillColor(225, 29, 72); // Rose-600
      doc.rect(margin, y, 2.5, 54, "F");

      // Category Tag
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setFillColor(254, 242, 242); // rose-50
      doc.rect(margin + 5, y + 4, 30, 4.5, "F");
      doc.setTextColor(225, 29, 72); // rose-600
      doc.text(vendor.category.toUpperCase(), margin + 7, y + 7.5);

      // Name
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(17, 24, 39); // gray-900
      doc.text(vendor.name, margin + 5, y + 14);

      // Contact Info
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(107, 114, 128); // gray-500
      let contactLine = "";
      if (vendor.contactPerson) contactLine += `CP: ${vendor.contactPerson}  |  `;
      contactLine += `Telp: ${vendor.contact || "-"}`;
      doc.text(contactLine, margin + 5, y + 19);

      // Status Vendor
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(107, 114, 128);
      doc.text(`Status Layanan: `, margin + 5, y + 23.5);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(16, 185, 129); // emerald-500
      doc.text(vendor.status, margin + 29, y + 23.5);

      // Financial box
      const boxX = margin + 105;
      const boxY = y + 4;
      const boxWidth = 70;
      doc.setFillColor(249, 250, 251); // gray-50
      doc.setDrawColor(243, 244, 246); // gray-100
      doc.rect(boxX, boxY, boxWidth, 21, "DF");

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(75, 85, 99);
      doc.text("Nilai Kontrak:", boxX + 4, boxY + 5);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(31, 41, 55);
      doc.text(formatRupiah(vendor.price), boxX + 32, boxY + 5);

      const paid = calculatePaid(vendor);
      const remaining = Math.max(0, vendor.price - paid);

      doc.setFont("Helvetica", "normal");
      doc.setTextColor(75, 85, 99);
      doc.text("Telah Dibayar:", boxX + 4, boxY + 10);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(37, 99, 235); // blue-600
      doc.text(formatRupiah(paid), boxX + 32, boxY + 10);

      doc.setFont("Helvetica", "normal");
      doc.setTextColor(75, 85, 99);
      doc.text("Sisa Tagihan:", boxX + 4, boxY + 15);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(225, 29, 72); // rose-600
      doc.text(formatRupiah(remaining), boxX + 32, boxY + 15);

      // Progress bar for this vendor
      const vendProgress = vendor.price > 0 ? Math.round((paid / vendor.price) * 100) : 0;
      doc.setFillColor(229, 231, 235);
      doc.rect(boxX + 4, boxY + 18, boxWidth - 8, 1.5, "F");
      doc.setFillColor(16, 185, 129);
      doc.rect(boxX + 4, boxY + 18, ((boxWidth - 8) * vendProgress) / 100, 1.5, "F");

      // Checklist summary header
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(55, 65, 81);
      
      const finishedTasksCount = (vendor.todoChecklist || []).length;
      doc.text(`Progres Checklist Tugas (${finishedTasksCount} dari ${DEFAULT_TASKS.length} selesai):`, margin + 5, y + 29.5);

      // Render 2 columns of tasks
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      
      let taskY = y + 34;
      DEFAULT_TASKS.forEach((task, tIdx) => {
        const isCompleted = (vendor.todoChecklist || []).includes(task);
        const colOffset = tIdx % 2 === 0 ? 0 : 90;
        const rowOffset = Math.floor(tIdx / 2) * 4.5;
        
        doc.setDrawColor(156, 163, 175);
        doc.setFillColor(isCompleted ? 240 : 255, isCompleted ? 253 : 255, isCompleted ? 244 : 255);
        doc.rect(margin + 5 + colOffset, taskY + rowOffset - 2, 2.5, 2.5, "DF");
        
        if (isCompleted) {
          doc.setFont("Helvetica", "bold");
          doc.setTextColor(16, 185, 129);
          doc.text("v", margin + 5.7 + colOffset, taskY + rowOffset - 0.2);
          
          doc.setFont("Helvetica", "normal");
          doc.setTextColor(107, 114, 128);
          doc.text(task, margin + 9 + colOffset, taskY + rowOffset);
        } else {
          doc.setFont("Helvetica", "normal");
          doc.setTextColor(55, 65, 81);
          doc.text(task, margin + 9 + colOffset, taskY + rowOffset);
        }
      });

      // Location details or notes
      if (vendor.mapLocationName) {
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(107, 114, 128);
        doc.text(`Alamat Lokasi: `, margin + 5, y + 49.5);
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(31, 41, 55);
        doc.text(vendor.mapLocationName, margin + 25, y + 49.5);
      } else if (vendor.notes) {
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(107, 114, 128);
        doc.text(`Catatan: `, margin + 5, y + 49.5);
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(55, 65, 81);
        
        const wrappedNotes = doc.splitTextToSize(vendor.notes, 160);
        doc.text(wrappedNotes[0] || "", margin + 17, y + 49.5);
      }

      y += 62;
    });

    // Signatures/remarks
    checkOverflow(35);
    
    y += 5;
    doc.setDrawColor(229, 231, 235);
    doc.line(margin, y, margin + contentWidth, y);
    y += 6;

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text("Catatan & Ketentuan Umum Laporan:", margin, y);
    y += 4.5;
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text("1. Laporan ini dicetak secara digital dan sah sebagai ringkasan kesepakatan internal kepanitiaan pernikahan.", margin, y);
    y += 4;
    doc.text("2. Seluruh progres keuangan bersumber langsung dari buku kas real-time di sistem Rencana Pernikahan Kita.", margin, y);
    y += 4;
    doc.text("3. Harap lakukan konfirmasi serta koordinasi berkala dengan para vendor terpilih untuk detail final pelaksanaan.", margin, y);
    
    // Page count decorations to all pages retrospectively
    for (let i = 1; i <= pageNum; i++) {
      doc.setPage(i);
      
      // Top accent bar
      doc.setFillColor(244, 63, 94); // rose-500
      doc.rect(0, 0, pageWidth, 4, "F");

      // Footer
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(156, 163, 175);
      doc.text("Rencana Pernikahan Kita - Laporan Resmi Vendor Terpilih", margin, pageHeight - 10);
      doc.text(`Halaman ${i} dari ${pageNum}`, pageWidth - margin, pageHeight - 10, { align: "right" });
    }

    const filename = `Laporan_Vendor_Pernikahan_${brideName}_${groomName}.pdf`.replace(/\s+/g, "_");
    doc.save(filename);
  };

  return (
    <div id="selected-vendors-section" className="space-y-6 animate-fadeIn">
      {/* Visual Header */}
      <div className="bg-gradient-to-tr from-emerald-50 to-teal-50/20 border border-emerald-100 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2.5">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-600" />
              Grup Vendor Terpilih
            </h2>
            <p className="text-xs text-gray-500">
              Halaman khusus untuk mengelompokkan dan memantau progres pelaksanaan tugas dari vendor yang telah Anda setujui.
            </p>
          </div>
          {chosenVendors.length > 0 && (
            <button
              onClick={handleExportPDF}
              className="bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              Ekspor Laporan PDF
            </button>
          )}
        </div>

        {/* Quick overall numbers */}
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center shrink-0">
          <div className="bg-white px-4 py-2 rounded-xl border border-emerald-100 shadow-2xs">
            <span className="text-[10px] font-mono uppercase text-gray-400 block font-bold">Total Nilai Kontrak</span>
            <span className="text-base font-bold text-emerald-700">{formatRupiah(totalContractValue)}</span>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl border border-emerald-100 shadow-2xs">
            <span className="text-[10px] font-mono uppercase text-gray-400 block font-bold">Telah Terbayar</span>
            <span className="text-base font-bold text-blue-600">{formatRupiah(totalPaidAmount)}</span>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl border border-emerald-100 shadow-2xs">
            <span className="text-[10px] font-mono uppercase text-gray-400 block font-bold">Sisa Tagihan</span>
            <span className="text-base font-bold text-rose-500">{formatRupiah(totalOutstanding)}</span>
          </div>
        </div>
      </div>

      {/* Contract Progress Bar */}
      {chosenVendors.length > 0 && (
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-xs font-semibold text-gray-700">
            <span className="flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Progres Pembayaran Seluruh Vendor Terpilih
            </span>
            <span className="text-emerald-700">{progressPercent}% Lunas</span>
          </div>
          <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
            <div 
              style={{ width: `${progressPercent}%` }}
              className="bg-emerald-500 h-full transition-all duration-500"
            />
          </div>
        </div>
      )}

      {/* Main content area */}
      {chosenVendors.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-xs">
          <Award className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-base font-bold text-gray-700">Belum ada Vendor Terpilih</h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto mt-2">
            Silakan buka tab <strong className="text-rose-500">Manajemen Vendor</strong>, pilih salah satu vendor riset Anda, buka tombol <strong className="text-rose-500">Cicilan & Detail</strong>, lalu klik <strong className="text-emerald-600">"Tandai Sebagai Vendor Terpilih"</strong> untuk mengelompokkannya di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {chosenVendors.map(vendor => {
            const paid = calculatePaid(vendor);
            const remaining = Math.max(0, vendor.price - paid);
            const paymentProgress = vendor.price > 0 ? Math.round((paid / vendor.price) * 100) : 0;
            const isExpanded = expandedVendorId === vendor.id;

            // Generate clean whatsapp URL
            const waPhone = (vendor.contact || "").replace(/[^\d+]/g, "").replace(/^0/, "62");
            const waMsg = `Halo ${vendor.contactPerson || vendor.name}, saya ingin koordinasi perihal vendor pernikahan kami...`;
            const waLink = `https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`;

            return (
              <div 
                key={vendor.id} 
                className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition overflow-hidden"
              >
                {/* Header Summary Row */}
                <div 
                  onClick={() => setExpandedVendorId(isExpanded ? null : vendor.id)}
                  className="p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 cursor-pointer hover:bg-gray-50/30 transition"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-rose-50 text-rose-600 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                        {vendor.category}
                      </span>
                      <span className="bg-emerald-50 text-emerald-700 text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-0.5">
                        <CheckCircle className="w-2.5 h-2.5" /> Terpilih
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">{vendor.name}</h3>
                    
                    {/* Contact details summary */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                      {vendor.contactPerson && (
                        <span className="font-semibold text-gray-700">CP: {vendor.contactPerson}</span>
                      )}
                      {vendor.contact && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-gray-400" /> {vendor.contact}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pricing and Quick progress */}
                  <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-gray-50 pt-3 md:pt-0">
                    <div className="text-left md:text-right space-y-0.5">
                      <span className="text-[10px] text-gray-400 block uppercase font-mono">Nilai Kontrak</span>
                      <span className="text-base font-bold text-gray-800 block">{formatRupiah(vendor.price)}</span>
                      <span className="text-[10px] text-gray-400 block font-mono">Status: <strong className="text-emerald-600">{vendor.status}</strong></span>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Radial or compact linear progress indicator */}
                      <div className="text-right hidden sm:block">
                        <span className="text-[10px] text-gray-400 block uppercase font-mono">Terbayar</span>
                        <span className="text-xs font-bold text-emerald-600 block">{paymentProgress}% ({formatRupiah(paid)})</span>
                      </div>

                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded details tab */}
                {isExpanded && (
                  <div className="border-t border-gray-100 bg-gray-50/40 p-5 space-y-6 animate-fadeIn">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                      
                      {/* Left: Checklists and coordination - col span 7 */}
                      <div className="md:col-span-7 space-y-4">
                        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs space-y-3">
                          <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider font-mono flex items-center justify-between">
                            <span>Checklist Pelaksanaan Tugas Vendor</span>
                            <span className="text-[10px] text-emerald-600 lowercase">
                              {(vendor.todoChecklist || []).length} dari {DEFAULT_TASKS.length} selesai
                            </span>
                          </h4>

                          <div className="space-y-2">
                            {DEFAULT_TASKS.map((task, idx) => {
                              const isCompleted = (vendor.todoChecklist || []).includes(task);
                              return (
                                <label 
                                  key={idx} 
                                  className={`flex items-start gap-2.5 p-2 rounded-lg border text-xs transition cursor-pointer ${
                                    isCompleted 
                                      ? "bg-emerald-50/20 border-emerald-100 text-gray-500" 
                                      : "bg-white border-gray-100 text-gray-700 hover:bg-gray-50/50"
                                  }`}
                                >
                                  <input 
                                    type="checkbox"
                                    checked={isCompleted}
                                    onChange={() => handleToggleTask(vendor.id, task)}
                                    className="mt-0.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                                  />
                                  <span className={isCompleted ? "line-through text-gray-400 font-medium" : "font-medium"}>
                                    {task}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        {/* Action items / quick links */}
                        <div className="flex gap-2.5 flex-wrap">
                          {vendor.contact && (
                            <a 
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 transition shadow-sm"
                            >
                              <MessageSquare className="w-4 h-4" /> Hubungi via WhatsApp
                            </a>
                          )}
                          {vendor.contact && (
                            <a 
                              href={`tel:${vendor.contact}`}
                              className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 transition"
                            >
                              <Phone className="w-4 h-4 text-gray-400" /> Hubungi Telepon
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Right: Notes, flyer visual and balance sheet - col span 5 */}
                      <div className="md:col-span-5 space-y-4">
                        {/* Cost balance sheet */}
                        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs space-y-3.5">
                          <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider font-mono">Buku Kas Vendor</h4>
                          
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-gray-400">Total Harga Kontrak</span>
                              <span className="font-semibold text-gray-800">{formatRupiah(vendor.price)}</span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-2">
                              <span className="text-gray-400">Telah Dibayarkan</span>
                              <span className="font-semibold text-emerald-600">({formatRupiah(paid)})</span>
                            </div>
                            <div className="flex justify-between pt-1 text-sm font-bold">
                              <span className="text-gray-800">Sisa Pembayaran</span>
                              <span className="text-rose-500">{formatRupiah(remaining)}</span>
                            </div>
                          </div>

                          {/* Payment progress bar inside card */}
                          <div className="space-y-1">
                            <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                              <div 
                                style={{ width: `${paymentProgress}%` }}
                                className="bg-emerald-500 h-full"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Image screenshot if available */}
                        {(() => {
                          const photos = vendor.photoUrls && vendor.photoUrls.length > 0 
                            ? vendor.photoUrls 
                            : (vendor.photoUrl ? [vendor.photoUrl] : []);
                          
                          if (photos.length === 0) {
                            return (
                              <div className="border border-dashed border-gray-200 rounded-xl p-4 text-center bg-gray-50/50 flex flex-col items-center justify-center">
                                <Camera className="w-6 h-6 text-gray-300 mb-1" />
                                <span className="text-[10px] font-semibold text-gray-400">Belum ada lampiran foto flyer</span>
                              </div>
                            );
                          }

                          return (
                            <div className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-2xs space-y-3">
                              <span className="text-[10px] font-mono uppercase text-gray-400 block font-bold">Brosur & Referensi Layanan ({photos.length})</span>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {photos.map((url, idx) => (
                                  <div key={idx} className="relative group bg-gray-50 rounded-lg p-1 border border-gray-100 shadow-3xs">
                                    <img 
                                      src={url} 
                                      alt={`Layanan ${vendor.name} ${idx + 1}`}
                                      className="h-24 w-full object-cover rounded cursor-pointer hover:brightness-95 transition"
                                      onClick={() => setLightboxUrl(url)}
                                      referrerPolicy="no-referrer"
                                    />
                                    <div className="flex gap-1 mt-1">
                                      <button
                                        type="button"
                                        onClick={() => setLightboxUrl(url)}
                                        className="flex-1 bg-gray-100 hover:bg-rose-50 text-gray-600 hover:text-rose-600 rounded py-1 px-1 flex items-center justify-center gap-0.5 text-[9px] font-bold transition"
                                      >
                                        <Eye className="w-3 h-3" /> Pratinjau
                                      </button>
                                      <a
                                        href={url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="bg-gray-100 hover:bg-rose-50 text-gray-600 hover:text-rose-600 rounded p-1 flex items-center justify-center transition"
                                        title="Buka Asli"
                                      >
                                        <ExternalLink className="w-3 h-3" />
                                      </a>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })()}

                        {/* Catatan Tambahan */}
                        {vendor.notes && (
                          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs">
                            <span className="text-[10px] font-mono uppercase text-gray-400 block font-bold mb-1">Catatan Tambahan</span>
                            <p className="text-xs text-gray-600 italic">"{vendor.notes}"</p>
                          </div>
                        )}

                        {/* Lokasi Google Maps Integrasi */}
                        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase text-gray-400 block font-bold flex items-center gap-1">
                              📍 Lokasi Kantor / Venue Vendor
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMapVendorId(editingMapVendorId === vendor.id ? null : vendor.id);
                                setTempLocationName(vendor.mapLocationName || vendor.name);
                              }}
                              className="text-[10px] text-rose-500 hover:text-rose-600 font-bold hover:underline"
                            >
                              {editingMapVendorId === vendor.id ? "Selesai" : (vendor.mapLocationName ? "Ubah Lokasi" : "Set Lokasi Gedung/Kantor")}
                            </button>
                          </div>

                          {editingMapVendorId === vendor.id ? (
                            <div className="space-y-2 animate-fadeIn">
                              <label className="block text-[10px] font-medium text-gray-700">Nama Tempat / Alamat Gedung / Kota</label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  className="border border-gray-300 rounded-lg px-2.5 py-1 text-xs flex-1 text-gray-800 bg-white"
                                  placeholder="Contoh: Sasana Kriya TMII Jakarta"
                                  value={tempLocationName}
                                  onChange={e => setTempLocationName(e.target.value)}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveLocation(vendor.id)}
                                  className="bg-rose-500 text-white font-bold text-xs px-3 py-1 rounded-lg hover:bg-rose-600 transition"
                                >
                                  Simpan
                                </button>
                              </div>
                              <p className="text-[9px] text-gray-400">Peta interaktif akan diperbarui otomatis setelah Anda menyimpan.</p>
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {vendor.mapLocationName ? (
                                <p className="text-xs text-gray-700 font-semibold flex items-center gap-1">
                                  🏢 Tempat Terpilih: <span className="text-rose-600">{vendor.mapLocationName}</span>
                                </p>
                              ) : (
                                <p className="text-xs text-gray-400 italic">Belum ada nama lokasi terdaftar. Default ke nama vendor.</p>
                              )}
                              
                              {/* Google Maps Real Iframe Embed */}
                              <div className="w-full h-56 rounded-xl overflow-hidden border border-gray-200/60 shadow-inner bg-slate-50 relative">
                                <iframe
                                  title={`Peta Lokasi ${vendor.name}`}
                                  width="100%"
                                  height="100%"
                                  style={{ border: 0 }}
                                  loading="lazy"
                                  allowFullScreen
                                  referrerPolicy="no-referrer"
                                  src={`https://maps.google.com/maps?q=${encodeURIComponent(vendor.mapLocationName || vendor.name)}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                                />
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-gray-400 bg-gray-50 p-2 rounded-lg border border-gray-100">
                                <span>🗺️ Peta Google Maps Asli Aktif</span>
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(vendor.mapLocationName || vendor.name)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-rose-500 hover:underline font-bold"
                                >
                                  Buka di Google Maps App ↗
                                </a>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                    </div>
                  </div>
                )}
              </div>
            );
          })}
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
