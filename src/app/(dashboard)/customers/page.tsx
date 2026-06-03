"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Phone, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

interface Customer {
  id: string;
  name: string;
  mobile?: string | null;
  address?: string | null;
  email?: string | null;
  loyaltyPoints: number;
  totalOrders: number;
  totalSpending: number;
  createdAt: string;
}

export default function CustomersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: "", mobile: "", address: "", email: "" });

  const { data } = useQuery<{ customers: Customer[] }>({
    queryKey: ["customers", search],
    queryFn: () => fetch(`/api/customers?search=${encodeURIComponent(search)}`).then((r) => r.json()),
  });

  const addMutation = useMutation({
    mutationFn: () => fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      setDialogOpen(false);
      setForm({ name: "", mobile: "", address: "", email: "" });
      toast({ title: "Customer added" });
    },
    onError: () => toast({ title: "Failed to add customer", variant: "destructive" }),
  });

  const customers = data?.customers || [];

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-muted-foreground text-sm">{customers.length} customers</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Customer
        </Button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search by name or mobile..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {customers.map((customer) => (
          <div key={customer.id} className="border rounded-xl p-4 bg-card hover:shadow-sm transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
                  <span className="text-orange-600 font-bold text-sm">{customer.name[0]?.toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-semibold text-sm">{customer.name}</p>
                  {customer.mobile && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {customer.mobile}
                    </p>
                  )}
                </div>
              </div>
              {customer.loyaltyPoints > 0 && (
                <Badge variant="secondary" className="flex items-center gap-1 text-xs">
                  <Star className="w-3 h-3 text-yellow-500" /> {customer.loyaltyPoints} pts
                </Badge>
              )}
            </div>

            {customer.address && (
              <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2">
                <MapPin className="w-3 h-3" /> {customer.address}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 text-center border-t pt-2 mt-1">
              <div>
                <p className="text-xs text-muted-foreground">Orders</p>
                <p className="font-bold text-sm">{customer.totalOrders}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Spending</p>
                <p className="font-bold text-sm text-primary">{formatCurrency(customer.totalSpending)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Avg</p>
                <p className="font-bold text-sm">{formatCurrency(customer.totalOrders > 0 ? customer.totalSpending / customer.totalOrders : 0)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {customers.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No customers found</p>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Name *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Customer name" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Mobile</label>
              <Input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="+91 9876543210" type="tel" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Address</label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Email</label>
              <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" type="email" className="mt-1" />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button className="flex-1" onClick={() => addMutation.mutate()} disabled={!form.name || addMutation.isPending}>
                {addMutation.isPending ? "Adding..." : "Add Customer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
