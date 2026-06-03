"use client";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Save, Store, Printer, Percent, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const [form, setForm] = useState<Record<string, string>>({});

  const { data: settings } = useQuery<Record<string, string>>({
    queryKey: ["settings"],
    queryFn: () => fetch("/api/settings").then((r) => r.json()),
  });

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () => fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }),
    onSuccess: () => toast({ title: "Settings saved successfully" }),
    onError: () => toast({ title: "Failed to save settings", variant: "destructive" }),
  });

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold">Settings</h1>
        <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
          <Save className="w-4 h-4 mr-2" />
          {saveMutation.isPending ? "Saving..." : "Save All"}
        </Button>
      </div>

      {/* Restaurant Info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Store className="w-4 h-4 text-primary" /> Restaurant Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="text-sm font-medium">Restaurant Name</label>
            <Input value={form.restaurant_name || ""} onChange={(e) => set("restaurant_name", e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium">Address</label>
            <Input value={form.address || ""} onChange={(e) => set("address", e.target.value)} className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Phone Number</label>
              <Input value={form.phone || ""} onChange={(e) => set("phone", e.target.value)} type="tel" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">GSTIN</label>
              <Input value={form.gst_number || ""} onChange={(e) => set("gst_number", e.target.value)} placeholder="32AAAAA0000A1Z5" className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Bill Prefix</label>
              <Input value={form.bill_prefix || "RR"} onChange={(e) => set("bill_prefix", e.target.value)} placeholder="RR" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Token Prefix</label>
              <Input value={form.token_prefix || "T"} onChange={(e) => set("token_prefix", e.target.value)} placeholder="T" className="mt-1" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Percent className="w-4 h-4 text-primary" /> Payment & GST
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Default GST %</label>
              <Input value={form.default_gst || "5"} onChange={(e) => set("default_gst", e.target.value)} type="number" min="0" max="28" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">GST Type</label>
              <Select value={form.gst_type || "INCLUSIVE"} onValueChange={(v) => set("gst_type", v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INCLUSIVE">GST Inclusive</SelectItem>
                  <SelectItem value="EXCLUSIVE">GST Exclusive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">UPI ID</label>
            <Input value={form.upi_id || ""} onChange={(e) => set("upi_id", e.target.value)} placeholder="raihan@upi" className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium">WhatsApp Number</label>
            <Input value={form.whatsapp_number || ""} onChange={(e) => set("whatsapp_number", e.target.value)} type="tel" placeholder="+91 9876543210" className="mt-1" />
          </div>
        </CardContent>
      </Card>

      {/* Printer Settings */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Printer className="w-4 h-4 text-primary" /> Printer Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="text-sm font-medium">Thermal Printer Size</label>
            <Select value={form.thermal_printer || "80mm"} onValueChange={(v) => set("thermal_printer", v)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="58mm">58mm Thermal Printer</SelectItem>
                <SelectItem value="80mm">80mm Thermal Printer</SelectItem>
                <SelectItem value="browser">Browser Print (A4)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Messages */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" /> Bill Messages
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <label className="text-sm font-medium">Thank You Message</label>
            <Input value={form.thank_you_message || ""} onChange={(e) => set("thank_you_message", e.target.value)} placeholder="Thank you for visiting!" className="mt-1" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
