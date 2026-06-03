"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Minus, AlertTriangle, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { formatDateTime } from "@/lib/utils";

interface InventoryItem {
  id: string;
  productId: string;
  currentStock: number;
  unit: string;
  lowStockAlert: number;
  product: { id: string; name: string; category?: { name: string } | null };
  transactions: Array<{ type: string; quantity: number; createdAt: string; reason?: string | null }>;
}

export default function InventoryPage() {
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [txType, setTxType] = useState<"IN" | "OUT" | "ADJUSTMENT">("IN");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");

  const { data: rawItems, isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: () => fetch("/api/inventory").then((r) => r.json()),
  });
  const items: InventoryItem[] = Array.isArray(rawItems) ? rawItems : [];

  const updateMutation = useMutation({
    mutationFn: () => fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: selectedItem?.productId,
        type: txType,
        quantity: parseFloat(qty),
        reason,
      }),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory"] });
      setDialogOpen(false);
      setQty("");
      setReason("");
      toast({ title: "Stock updated" });
    },
    onError: () => toast({ title: "Failed to update stock", variant: "destructive" }),
  });

  const lowStock = items.filter((i) => i.currentStock <= i.lowStockAlert);

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Inventory</h1>
        <p className="text-muted-foreground text-sm">{items.length} items tracked</p>
      </div>

      {lowStock.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4 mb-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm text-yellow-800 dark:text-yellow-300">Low Stock Alert</p>
            <p className="text-xs text-yellow-700 dark:text-yellow-400">
              {lowStock.map((i) => i.product.name).join(", ")} — need restocking
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => {
            const low = item.currentStock <= item.lowStockAlert;
            return (
              <div key={item.id} className="border rounded-xl p-4 bg-card hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-sm">{item.product.name}</p>
                    <p className="text-xs text-muted-foreground">{item.product.category?.name}</p>
                  </div>
                  <Badge variant={low ? "warning" : "success"}>
                    {low ? "Low" : "OK"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-primary">{item.currentStock}</p>
                    <p className="text-xs text-muted-foreground">{item.unit}</p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <p>Alert at: {item.lowStockAlert}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => {
                    setSelectedItem(item);
                    setTxType("IN");
                    setDialogOpen(true);
                  }}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Stock In
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => {
                    setSelectedItem(item);
                    setTxType("OUT");
                    setDialogOpen(true);
                  }}>
                    <Minus className="w-3.5 h-3.5 mr-1" /> Stock Out
                  </Button>
                </div>

                {item.transactions.length > 0 && (
                  <div className="mt-2 text-xs text-muted-foreground border-t pt-2">
                    Last: {item.transactions[0].type} {item.transactions[0].quantity} {item.unit} — {formatDateTime(item.transactions[0].createdAt)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {txType === "IN" ? "Add Stock" : txType === "OUT" ? "Remove Stock" : "Adjust Stock"}
            </DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-3">
              <div className="bg-muted rounded-lg p-3">
                <p className="font-medium text-sm">{selectedItem.product.name}</p>
                <p className="text-xs text-muted-foreground">Current: {selectedItem.currentStock} {selectedItem.unit}</p>
              </div>
              <div>
                <label className="text-sm font-medium">Transaction Type</label>
                <Select value={txType} onValueChange={(v) => setTxType(v as "IN" | "OUT" | "ADJUSTMENT")}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN">Stock In</SelectItem>
                    <SelectItem value="OUT">Stock Out</SelectItem>
                    <SelectItem value="ADJUSTMENT">Adjustment (Set exact)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Quantity ({selectedItem.unit}) *</label>
                <Input
                  type="number"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="Enter quantity"
                  min="0"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Reason</label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional reason"
                  className="mt-1"
                />
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button
                  className="flex-1"
                  onClick={() => updateMutation.mutate()}
                  disabled={!qty || updateMutation.isPending}
                >
                  {updateMutation.isPending ? "Updating..." : "Update Stock"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
