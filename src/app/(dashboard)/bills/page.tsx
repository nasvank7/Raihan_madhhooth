"use client";
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Eye, Printer, XCircle, Pencil, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { useReactToPrint } from "react-to-print";
import { BillPrint } from "@/components/print/BillPrint";

type BillViewData = Parameters<typeof BillPrint>[0]["bill"];

interface BillRow {
  id: string;
  billNumber: string;
  date: string;
  customerName?: string | null;
  customerMobile?: string | null;
  cashierId: string;
  cashier: { name: string };
  grandTotal: number;
  paymentMethod: string;
  cashAmount: number;
  upiAmount: number;
  cardAmount: number;
  upiRef?: string | null;
  cardRef?: string | null;
  status: string;
  tokenNumber?: number | null;
  notes?: string | null;
}

export default function BillsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [viewBill, setViewBill] = useState<BillViewData | null>(null);
  const [editBill, setEditBill] = useState<BillRow | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const { data: settings } = useQuery<Record<string, string>>({
    queryKey: ["settings"],
    queryFn: () => fetch("/api/settings").then((r) => r.json()),
  });

  const { data: me } = useQuery<{ id: string; role: string }>({
    queryKey: ["me"],
    queryFn: () => fetch("/api/auth/me").then((r) => r.json()),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["bills", page, search],
    queryFn: () =>
      fetch(`/api/bills?page=${page}&limit=20&search=${encodeURIComponent(search)}`).then((r) => r.json()),
  });

  const cancelMutation = useMutation({
    mutationFn: (bill: BillRow) =>
      fetch(`/api/bills/${bill.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "STATUS", status: "CANCELLED", notes: `Cancelled by ${me?.role}` }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bills"] });
      toast({ title: "Bill cancelled" });
    },
    onError: () => toast({ title: "Failed to cancel", variant: "destructive" }),
  });

  const handlePrint = useReactToPrint({ contentRef: printRef });

  const bills: BillRow[] = Array.isArray(data?.bills) ? data.bills : [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 20);

  const statusColor: Record<string, "success" | "destructive" | "secondary"> = {
    PAID: "success",
    CANCELLED: "destructive",
    REFUNDED: "secondary",
  };

  // A cashier can only edit their own same-day bills
  const canEdit = (bill: BillRow) => {
    if (bill.status !== "PAID") return false;
    if (!me) return false;
    if (me.role === "SUPER_ADMIN" || me.role === "MANAGER") return true;
    // CASHIER: own bill + same day
    if (bill.cashierId !== me.id) return false;
    const billDate = new Date(bill.date);
    const now = new Date();
    return (
      billDate.getFullYear() === now.getFullYear() &&
      billDate.getMonth() === now.getMonth() &&
      billDate.getDate() === now.getDate()
    );
  };

  const ActionButtons = ({ bill }: { bill: BillRow }) => (
    <div className="flex items-center gap-1">
      <Button size="sm" variant="ghost" className="h-7 px-2" title="View"
        onClick={() => setViewBill(bill as unknown as BillViewData)}>
        <Eye className="w-3.5 h-3.5" />
      </Button>
      {canEdit(bill) && (
        <Button size="sm" variant="ghost" className="h-7 px-2 text-blue-500" title="Edit"
          onClick={() => setEditBill(bill)}>
          <Pencil className="w-3.5 h-3.5" />
        </Button>
      )}
      {bill.status === "PAID" && (me?.role === "SUPER_ADMIN" || me?.role === "MANAGER") && (
        <Button size="sm" variant="ghost" className="h-7 px-2 text-red-400" title="Cancel"
          onClick={() => { if (confirm(`Cancel bill ${bill.billNumber}?`)) cancelMutation.mutate(bill); }}>
          <XCircle className="w-3.5 h-3.5" />
        </Button>
      )}
    </div>
  );

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Bill History</h1>
        <p className="text-muted-foreground text-sm">{total} total bills</p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search by bill number, customer name or mobile..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(10)].map((_, i) => <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />)}
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="block md:hidden space-y-2">
            {bills.map((bill) => (
              <div key={bill.id} className="border rounded-xl p-3 bg-card">
                <div className="flex justify-between items-start mb-1">
                  <div>
                    <p className="font-semibold text-sm">{bill.billNumber}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(bill.date)}</p>
                  </div>
                  <Badge variant={statusColor[bill.status] || "secondary"}>{bill.status}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm">{bill.customerName || "Walk-in"}</p>
                    <p className="text-xs text-muted-foreground">{bill.paymentMethod} · Token #{bill.tokenNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{formatCurrency(bill.grandTotal)}</p>
                    <ActionButtons bill={bill} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-2 px-3 font-medium">Bill #</th>
                  <th className="text-left py-2 px-3 font-medium">Date & Time</th>
                  <th className="text-left py-2 px-3 font-medium">Customer</th>
                  <th className="text-left py-2 px-3 font-medium">Cashier</th>
                  <th className="text-right py-2 px-3 font-medium">Amount</th>
                  <th className="text-center py-2 px-3 font-medium">Payment</th>
                  <th className="text-center py-2 px-3 font-medium">Status</th>
                  <th className="text-center py-2 px-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => (
                  <tr key={bill.id} className="border-b hover:bg-muted/30 transition-colors">
                    <td className="py-2 px-3 font-medium">{bill.billNumber}</td>
                    <td className="py-2 px-3 text-muted-foreground text-xs">{formatDateTime(bill.date)}</td>
                    <td className="py-2 px-3">{bill.customerName || "Walk-in"}</td>
                    <td className="py-2 px-3 text-muted-foreground">{bill.cashier.name}</td>
                    <td className="py-2 px-3 text-right font-bold text-primary">{formatCurrency(bill.grandTotal)}</td>
                    <td className="py-2 px-3 text-center">
                      <Badge variant="secondary" className="text-xs">{bill.paymentMethod}</Badge>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <Badge variant={statusColor[bill.status] || "secondary"} className="text-xs">{bill.status}</Badge>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <ActionButtons bill={bill} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {bills.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>No bills found</p>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">Page {page} of {totalPages} · {total} bills</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* View Dialog */}
      <Dialog open={!!viewBill} onOpenChange={(o) => !o && setViewBill(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Bill Details</DialogTitle>
          </DialogHeader>
          {viewBill && (
            <div>
              <BillPrint ref={printRef} bill={viewBill} settings={settings || {}} />
              <Button className="w-full mt-4" onClick={() => handlePrint()}>
                <Printer className="w-4 h-4 mr-2" /> Print Bill
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      {editBill && (
        <EditBillDialog
          bill={editBill}
          role={me?.role || "CASHIER"}
          onClose={() => setEditBill(null)}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["bills"] });
            setEditBill(null);
          }}
        />
      )}
    </div>
  );
}

/* ── Edit Bill Dialog ── */
function EditBillDialog({
  bill,
  role,
  onClose,
  onSaved,
}: {
  bill: BillRow;
  role: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    customerName: bill.customerName || "",
    customerMobile: bill.customerMobile || "",
    paymentMethod: bill.paymentMethod,
    cashAmount: String(bill.cashAmount),
    upiAmount: String(bill.upiAmount),
    cardAmount: String(bill.cardAmount),
    upiRef: bill.upiRef || "",
    cardRef: bill.cardRef || "",
    notes: bill.notes || "",
    reason: "",
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.reason.trim()) {
      toast({ title: "Please enter a reason for editing", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/bills/${bill.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "EDIT",
          reason: form.reason,
          customerName: form.customerName || null,
          customerMobile: form.customerMobile || null,
          paymentMethod: form.paymentMethod,
          cashAmount: parseFloat(form.cashAmount) || 0,
          upiAmount: parseFloat(form.upiAmount) || 0,
          cardAmount: parseFloat(form.cardAmount) || 0,
          upiRef: form.upiRef || null,
          cardRef: form.cardRef || null,
          notes: form.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Failed to save", variant: "destructive" });
        return;
      }
      toast({ title: "Bill updated successfully" });
      onSaved();
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Bill — {bill.billNumber}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* Info banner */}
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-xs text-blue-700 dark:text-blue-300">
            {role === "CASHIER"
              ? "You can correct customer details and payment info on your own same-day bills."
              : "Edit customer info and payment details. All changes are logged for audit."}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Customer Name</label>
              <Input value={form.customerName} onChange={set("customerName")} placeholder="Walk-in" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Mobile</label>
              <Input value={form.customerMobile} onChange={set("customerMobile")} placeholder="+91..." type="tel" className="mt-1" />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Payment Method</label>
            <Select value={form.paymentMethod} onValueChange={(v) => setForm((f) => ({ ...f, paymentMethod: v }))}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">Cash</SelectItem>
                <SelectItem value="UPI">UPI</SelectItem>
                <SelectItem value="CARD">Card</SelectItem>
                <SelectItem value="SPLIT">Split</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(form.paymentMethod === "CASH" || form.paymentMethod === "SPLIT") && (
            <div>
              <label className="text-sm font-medium">Cash Amount (₹)</label>
              <Input value={form.cashAmount} onChange={set("cashAmount")} type="number" min="0" className="mt-1" />
            </div>
          )}
          {(form.paymentMethod === "UPI" || form.paymentMethod === "SPLIT") && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">UPI Amount (₹)</label>
                <Input value={form.upiAmount} onChange={set("upiAmount")} type="number" min="0" className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium">UPI Ref #</label>
                <Input value={form.upiRef} onChange={set("upiRef")} placeholder="Ref number" className="mt-1" />
              </div>
            </div>
          )}
          {form.paymentMethod === "CARD" && (
            <div>
              <label className="text-sm font-medium">Card Ref #</label>
              <Input value={form.cardRef} onChange={set("cardRef")} placeholder="Approval code" className="mt-1" />
            </div>
          )}

          <div>
            <label className="text-sm font-medium">Notes</label>
            <Input value={form.notes} onChange={set("notes")} placeholder="Optional internal note" className="mt-1" />
          </div>

          {/* Reason is mandatory — creates the audit trail */}
          <div>
            <label className="text-sm font-medium text-red-600 dark:text-red-400">
              Reason for Edit <span className="font-normal text-muted-foreground">(required — logged for audit)</span>
            </label>
            <Input
              value={form.reason}
              onChange={set("reason")}
              placeholder="e.g. Wrong payment method entered, customer name misspelled"
              className="mt-1 border-red-200 focus-visible:ring-red-400"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button className="flex-1" onClick={handleSave} disabled={saving || !form.reason.trim()}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
