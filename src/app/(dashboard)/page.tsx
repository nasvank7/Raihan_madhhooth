"use client";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, ShoppingBag, Receipt, IndianRupee, Award, Percent, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { format, parseISO } from "date-fns";

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => fetch("/api/dashboard").then((r) => r.json()),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  const stats = [
    { label: "Today's Revenue", value: formatCurrency(data?.today?.revenue || 0), sub: `${data?.today?.bills || 0} bills`, icon: IndianRupee, color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-950/30" },
    { label: "This Week", value: formatCurrency(data?.week?.revenue || 0), sub: `${data?.week?.bills || 0} bills`, icon: Calendar, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/30" },
    { label: "This Month", value: formatCurrency(data?.month?.revenue || 0), sub: `${data?.month?.bills || 0} bills`, icon: TrendingUp, color: "text-green-500", bg: "bg-green-50 dark:bg-green-950/30" },
    { label: "This Year", value: formatCurrency(data?.year?.revenue || 0), sub: `${data?.year?.bills || 0} bills`, icon: Award, color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-950/30" },
    { label: "Avg Bill Value", value: formatCurrency(data?.avgBillValue || 0), sub: "per transaction", icon: Receipt, color: "text-pink-500", bg: "bg-pink-50 dark:bg-pink-950/30" },
    { label: "GST Collected Today", value: formatCurrency(data?.totalGstToday || 0), sub: "CGST + SGST", icon: Percent, color: "text-yellow-500", bg: "bg-yellow-50 dark:bg-yellow-950/30" },
    { label: "Top Product Revenue", value: formatCurrency(data?.topProducts?.[0]?.revenue || 0), sub: data?.topProducts?.[0]?.name || "—", icon: ShoppingBag, color: "text-teal-500", bg: "bg-teal-50 dark:bg-teal-950/30" },
    { label: "Total Bills (Month)", value: `${data?.month?.bills || 0}`, sub: "completed orders", icon: Receipt, color: "text-indigo-500", bg: "bg-indigo-50 dark:bg-indigo-950/30" },
  ];

  const chartData = (data?.revenueChart || []).map((d: { date: string; revenue: number; bills: number }) => ({
    ...d,
    dateLabel: format(parseISO(d.date), "dd MMM"),
  }));

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Raihan Restaurant POS — Live Overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground truncate">{stat.label}</p>
                  <p className="text-lg md:text-xl font-bold mt-0.5 truncate">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{stat.sub}</p>
                </div>
                <div className={`p-2 rounded-lg ${stat.bg} shrink-0`}>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Revenue - Last 30 Days</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="dateLabel" tick={{ fontSize: 10 }} interval={4} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${v}`} />
              <Tooltip formatter={(v: number) => [`₹${v.toFixed(0)}`, "Revenue"]} />
              <Area type="monotone" dataKey="revenue" stroke="#f97316" fill="url(#colorRevenue)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Top Products */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Products This Month</CardTitle>
          </CardHeader>
          <CardContent>
            {(data?.topProducts || []).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No data yet</p>
            ) : (
              <div className="space-y-2">
                {(data?.topProducts || []).slice(0, 8).map((p: { name: string; revenue: number; quantity: number }, i: number) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-4 shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline">
                        <span className="text-sm font-medium truncate">{p.name}</span>
                        <span className="text-sm font-bold shrink-0 ml-2">{formatCurrency(p.revenue)}</span>
                      </div>
                      <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-1.5 mt-1">
                        <div
                          className="bg-primary h-1.5 rounded-full"
                          style={{ width: `${Math.min(100, (p.revenue / (data?.topProducts[0]?.revenue || 1)) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">{p.quantity}x</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bills per day chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Bills Per Day (Last 30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 10 }} interval={4} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="bills" fill="#f97316" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
