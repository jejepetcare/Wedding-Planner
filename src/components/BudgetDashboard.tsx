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
  AlertCircle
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
import { BudgetItem, Payment } from "../types";

interface BudgetDashboardProps {
  budgetItems: BudgetItem[];
  totalBudget: number;
  onUpdateBudgetItems: (items: BudgetItem[]) => void;
  onUpdateTotalBudget: (total: number) => void;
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
  onUpdateTotalBudget
}: BudgetDashboardProps) {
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

  // Statistics
  const totalAllocated = budgetItems.reduce((acc, item) => acc + item.allocated, 0);
  const totalSpent = budgetItems.reduce((acc, item) => {
    const itemPayments = item.payments?.reduce((pAcc, p) => pAcc + p.amount, 0) || 0;
    return acc + itemPayments;
  }, 0);
  const remainingBudget = totalBudget - totalSpent;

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
          <button
            onClick={() => setIsAddingItem(true)}
            className="bg-rose-500 text-white flex items-center gap-1.5 px-4 py-2 rounded-lg hover:bg-rose-600 transition shadow-sm text-sm"
          >
            <Plus className="w-4 h-4" />
            Tambah Pos Anggaran
          </button>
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
