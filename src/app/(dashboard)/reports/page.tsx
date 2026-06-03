"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { format, subDays } from "date-fns";

const COLORS = ["#f97316", "#3b82f6", "#10b981", "#a855f7", "#f43f5e"];

export default function ReportsPage() {
  const today = format(new Date(), "yyyy-MM-dd");
  const [from, setFrom] = useState(format(subDays(new Date(), 7), "yyyy-MM-dd"));
  const [to, setTo] = useState(today);

  const { data, isLoading } = useQuery({
    queryKey: ["reports", from, to],
    queryFn: () => fetch(`/api/reports?from=${from}&to=${to}`).then((r) => r.json()),
  });

  const exportCSV = () => {
    if (!data?.bills) return;
    const rows = [
      ["Bill #", "Date", "Customer", "Cashier", "Amount", "GST", "Discount", "Payment", "Status"],
      ...data.bills.map((b: {
        billNumber: string; date: string; customerName?: string;
        cashier: { name: string }; grandTotal: number; totalGst: number; discountAmount: number; paymentMethod: string; status: string;
      }) => [
        b.billNumber, new Date(b.date).toLocaleString(), b.customerName || "Walk-in",
        b.cashier.name, b.grandTotal, b.totalGst, b.discountAmount, b.paymentMethod, b.status,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report-${from}-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const paymentChart = (data?.paymentSales || []).map((p: { method: string; amount: number }) => ({
    name: p.method,
    value: p.amount,
  }));

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Sales Reports</h1>
          <p className="text-muted-foreground text-sm">Analyze your sales data</p>
        </div>
        <Button onClick={exportCSV} variant="outline">
          <Download className="w-4 h-4 mr-2" /> Export CSV
        </Button>
      </div>

      {/* Date Range */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">From:</label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">To:</label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
        </div>
        {/* Quick filters */}
        {[
          { label: "Today", from: today, to: today },
          { label: "7 Days", from: format(subDays(new Date(), 7), "yyyy-MM-dd"), to: today },
          { label: "30 Days", from: format(subDays(new Date(), 30), "yyyy-MM-dd"), to: today },
          { label: "This Month", from: format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), "yyyy-MM-dd"), to: today },
        ].map((q) => (
          <Button key={q.label} variant="outline" size="sm" onClick={() => { setFrom(q.from); setTo(q.to); }}>
            {q.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />)}
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            {[
              { label: "Total Revenue", value: formatCurrency(data?.summary?.totalRevenue || 0) },
              { label: "Total Bills", value: data?.summary?.totalBills || 0 },
              { label: "GST Collected", value: formatCurrency(data?.summary?.totalGst || 0) },
              { label: "Total Discount", value: formatCurrency(data?.summary?.totalDiscount || 0) },
              { label: "Cancelled Bills", value: data?.summary?.cancelledBills || 0 },
              { label: "Avg Bill Value", value: formatCurrency((data?.summary?.totalRevenue || 0) / Math.max(1, data?.summary?.totalBills || 1)) },
            ].map((s) => (
              <Card key={s.label}>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-bold mt-1">{s.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {/* Product wise */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Product-wise Sales</CardTitle>
              </CardHeader>
              <CardContent>
                {(data?.productSales || []).length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No data</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {data.productSales.map((p: { name: string; quantity: number; amount: number; gst: number }, i: number) => (
                      <div key={i} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                        <span className="truncate flex-1 mr-2">{p.name}</span>
                        <span className="text-muted-foreground mr-3">{p.quantity}x</span>
                        <span className="font-medium shrink-0">{formatCurrency(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment wise pie */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Payment Method Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {paymentChart.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No data</p>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={paymentChart} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                        {paymentChart.map((_: unknown, i: number) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* GST Summary */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">GST Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-sm text-muted-foreground">CGST</p>
                  <p className="text-xl font-bold">{formatCurrency((data?.summary?.totalGst || 0) / 2)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">SGST</p>
                  <p className="text-xl font-bold">{formatCurrency((data?.summary?.totalGst || 0) / 2)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total GST</p>
                  <p className="text-xl font-bold text-primary">{formatCurrency(data?.summary?.totalGst || 0)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
