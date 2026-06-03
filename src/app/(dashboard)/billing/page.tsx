"use client";
import { useState, useCallback, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus, Minus, Package, Printer, CreditCard, Banknote, Smartphone, RotateCcw, ChevronDown, X, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatCurrency, calculateGST } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { Product, Category, CartItem } from "@/types";
import { BillPrint } from "@/components/print/BillPrint";
import { useReactToPrint } from "react-to-print";

type PayMode = "CASH" | "UPI" | "CARD" | "SPLIT";

type BillData = {
  billNumber: string; tokenNumber: number; date: string;
  cashier: { name: string }; items: CartItem[]; subtotal: number;
  discountAmount: number; cgst: number; sgst: number; totalGst: number;
  roundOff: number; grandTotal: number; paymentMethod: string;
  customerName?: string; cashAmount?: number; upiRef?: string | null;
};

export default function BillingPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState(0);
  const [payMode, setPayMode] = useState<PayMode>("CASH");
  const [cashInput, setCashInput] = useState("");
  const [upiRef, setUpiRef] = useState("");
  const [cardRef, setCardRef] = useState("");
  const [upiSplit, setUpiSplit] = useState(0);
  const [cashSplit, setCashSplit] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [roundEnabled, setRoundEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [lastBill, setLastBill] = useState<BillData | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["products", "active"],
    queryFn: () => fetch("/api/products?active=true").then((r) => r.json()),
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: () => fetch("/api/categories").then((r) => r.json()),
  });

  const { data: settings } = useQuery<Record<string, string>>({
    queryKey: ["settings"],
    queryFn: () => fetch("/api/settings").then((r) => r.json()),
  });

  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCategory === "all" || p.categoryId === selectedCategory;
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const addToCart = useCallback((product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: i.quantity + 1, amount: (i.quantity + 1) * i.rate }
            : i
        );
      }
      const gst = calculateGST(product.price, product.gstPercent, product.gstInclusive);
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          rate: product.price,
          amount: product.price,
          gstPercent: product.gstPercent,
          gstAmount: gst.gst,
          cgst: gst.cgst,
          sgst: gst.sgst,
        },
      ];
    });
  }, []);

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.productId !== productId) return i;
          const qty = i.quantity + delta;
          if (qty <= 0) return null;
          const gst = calculateGST(i.rate * qty, i.gstPercent, true);
          return { ...i, quantity: qty, amount: i.rate * qty, gstAmount: gst.gst, cgst: gst.cgst, sgst: gst.sgst };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const updateRate = (productId: string, rate: number) => {
    setCart((prev) =>
      prev.map((i) => {
        if (i.productId !== productId) return i;
        const amt = rate * i.quantity;
        const gst = calculateGST(amt, i.gstPercent, true);
        return { ...i, rate, amount: amt, gstAmount: gst.gst, cgst: gst.cgst, sgst: gst.sgst };
      })
    );
  };

  const removeItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  // Calculations
  const subtotal = cart.reduce((a, b) => a + b.amount, 0);
  const discountAmount =
    discountType === "PERCENTAGE" ? (subtotal * discountValue) / 100 : discountValue;
  const afterDiscount = subtotal - discountAmount;
  const totalCgst = cart.reduce((a, b) => a + b.cgst * b.quantity, 0);
  const totalSgst = cart.reduce((a, b) => a + b.sgst * b.quantity, 0);
  const totalGst = totalCgst + totalSgst;
  const rawTotal = afterDiscount;
  const roundOff = roundEnabled ? Math.round(rawTotal) - rawTotal : 0;
  const grandTotal = rawTotal + roundOff;
  const change = payMode === "CASH" ? parseFloat(cashInput || "0") - grandTotal : 0;

  const handlePrint = useReactToPrint({
    contentRef: printRef,
  });

  const submitBill = async () => {
    if (cart.length === 0) {
      toast({ title: "Cart is empty", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        items: cart.map((i) => ({
          productId: i.productId,
          name: i.name,
          quantity: i.quantity,
          rate: i.rate,
          amount: i.amount,
          gstPercent: i.gstPercent,
          gstAmount: i.gstAmount,
          cgst: i.cgst,
          sgst: i.sgst,
        })),
        subtotal,
        discountType: discountValue > 0 ? discountType : undefined,
        discountValue,
        discountAmount,
        cgst: totalCgst,
        sgst: totalSgst,
        totalGst,
        roundOff,
        grandTotal,
        paymentMethod: payMode,
        cashAmount: payMode === "CASH" ? grandTotal : payMode === "SPLIT" ? cashSplit : 0,
        upiAmount: payMode === "UPI" ? grandTotal : payMode === "SPLIT" ? upiSplit : 0,
        cardAmount: payMode === "CARD" ? grandTotal : 0,
        upiRef: upiRef || null,
        cardRef: cardRef || null,
        customerName: customerName || null,
        customerMobile: customerMobile || null,
      };

      const res = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed");
      const bill = await res.json();
      setLastBill(bill as BillData);
      setShowSuccess(true);
      setTimeout(() => handlePrint(), 300);
    } catch {
      toast({ title: "Failed to create bill", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const resetBill = () => {
    setCart([]);
    setDiscountValue(0);
    setPayMode("CASH");
    setCashInput("");
    setUpiRef("");
    setCardRef("");
    setCustomerName("");
    setCustomerMobile("");
    setShowSuccess(false);
    setLastBill(null);
  };

  if (showSuccess && lastBill) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 gap-6">
        <div className="text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-green-700">Bill Created!</h2>
          <p className="text-gray-500 mt-1">Token #{lastBill?.tokenNumber} · {lastBill?.billNumber}</p>
          <p className="text-3xl font-bold text-primary mt-2">{formatCurrency(grandTotal)}</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => handlePrint()} variant="outline" size="lg">
            <Printer className="w-5 h-5 mr-2" /> Reprint
          </Button>
          <Button onClick={resetBill} size="lg">New Bill</Button>
        </div>

        <div style={{ display: "none" }}>
          {lastBill && <BillPrint ref={printRef} bill={lastBill} settings={settings || {}} />}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-full overflow-hidden">
      {/* Left: Product Grid */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Search & Category filter */}
        <div className="p-3 border-b space-y-2 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10"
              autoFocus
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
            <button
              onClick={() => setSelectedCategory("all")}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors",
                selectedCategory === "all" ? "bg-primary text-white" : "bg-secondary text-secondary-foreground"
              )}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors",
                  selectedCategory === cat.id ? "bg-primary text-white" : "bg-secondary text-secondary-foreground"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
            {filteredProducts.map((product) => {
              const inCart = cart.find((i) => i.productId === product.id);
              return (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className={cn(
                    "relative flex flex-col items-start p-3 rounded-xl border-2 text-left transition-all active:scale-95",
                    inCart
                      ? "border-primary bg-orange-50 dark:bg-orange-950/30"
                      : "border-border bg-card hover:border-primary/50 hover:bg-orange-50/50 dark:hover:bg-orange-950/10"
                  )}
                >
                  {inCart && (
                    <span className="absolute top-2 right-2 w-5 h-5 bg-primary text-white rounded-full text-xs flex items-center justify-center font-bold">
                      {inCart.quantity}
                    </span>
                  )}
                  <div className="w-8 h-8 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center mb-2">
                    <span className="text-lg">{product.categoryId ? "🍽️" : "📦"}</span>
                  </div>
                  <p className="text-xs font-semibold leading-tight line-clamp-2 mb-1">{product.name}</p>
                  <p className="text-sm font-bold text-primary">₹{product.price}</p>
                  {product.gstPercent > 0 && (
                    <p className="text-xs text-muted-foreground">GST {product.gstPercent}%</p>
                  )}
                </button>
              );
            })}
          </div>
          {filteredProducts.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No products found</p>
            </div>
          )}
        </div>
      </div>

      {/* Right: Bill Panel */}
      <div className="lg:w-[380px] xl:w-[420px] border-l flex flex-col bg-card shrink-0 max-h-screen lg:max-h-full overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b shrink-0">
          <h2 className="font-bold">Current Bill</h2>
          {cart.length > 0 && (
            <Button variant="ghost" size="sm" onClick={resetBill} className="text-red-500 h-7">
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Clear
            </Button>
          )}
        </div>

        {/* Customer info (collapsible) */}
        <div className="px-3 py-2 border-b shrink-0">
          <div className="flex gap-2">
            <Input
              placeholder="Customer name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="h-8 text-xs"
            />
            <Input
              placeholder="Mobile"
              value={customerMobile}
              onChange={(e) => setCustomerMobile(e.target.value)}
              className="h-8 text-xs w-32"
              type="tel"
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
              <ShoppingCartEmpty />
              <p className="text-sm mt-2">Tap a product to add</p>
            </div>
          ) : (
            <div className="divide-y">
              {cart.map((item) => (
                <div key={item.productId} className="flex items-center gap-2 p-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-xs text-muted-foreground">₹</span>
                      <input
                        type="number"
                        value={item.rate}
                        onChange={(e) => updateRate(item.productId, parseFloat(e.target.value) || 0)}
                        className="w-16 text-xs border rounded px-1 py-0.5 bg-transparent"
                        min={0}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateQty(item.productId, -1)}
                      className="w-7 h-7 rounded-md border flex items-center justify-center hover:bg-red-50 active:scale-95"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.productId, 1)}
                      className="w-7 h-7 rounded-md border flex items-center justify-center hover:bg-green-50 active:scale-95"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="text-right min-w-[60px]">
                    <p className="text-sm font-bold">₹{item.amount.toFixed(2)}</p>
                  </div>
                  <button onClick={() => removeItem(item.productId)} className="text-red-400 hover:text-red-600 p-1">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bill Summary */}
        {cart.length > 0 && (
          <div className="border-t p-3 space-y-2 shrink-0">
            {/* Discount */}
            <div className="flex items-center gap-2">
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "PERCENTAGE" | "FIXED")}
                className="text-xs border rounded px-2 py-1.5 bg-background"
              >
                <option value="PERCENTAGE">% Discount</option>
                <option value="FIXED">₹ Discount</option>
              </select>
              <Input
                type="number"
                value={discountValue || ""}
                onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="h-8 text-sm"
                min={0}
              />
            </div>

            {/* Totals */}
            <div className="space-y-1 text-sm">
              <Row label="Subtotal" value={formatCurrency(subtotal)} />
              {discountAmount > 0 && <Row label={`Discount (${discountType === "PERCENTAGE" ? discountValue + "%" : "Fixed"})`} value={`-${formatCurrency(discountAmount)}`} className="text-green-600" />}
              <Row label={`CGST`} value={formatCurrency(totalCgst)} />
              <Row label={`SGST`} value={formatCurrency(totalSgst)} />
              {roundEnabled && roundOff !== 0 && <Row label="Round Off" value={formatCurrency(roundOff)} />}
              <div className="flex justify-between items-center pt-1 border-t font-bold text-base">
                <span>Grand Total</span>
                <span className="text-primary text-lg">{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="grid grid-cols-4 gap-1">
              {(["CASH", "UPI", "CARD", "SPLIT"] as PayMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setPayMode(m)}
                  className={cn(
                    "flex flex-col items-center py-2 rounded-lg border text-xs font-medium transition-colors",
                    payMode === m ? "bg-primary text-white border-primary" : "border-border hover:bg-accent"
                  )}
                >
                  {m === "CASH" && <Banknote className="w-4 h-4 mb-0.5" />}
                  {m === "UPI" && <Smartphone className="w-4 h-4 mb-0.5" />}
                  {m === "CARD" && <CreditCard className="w-4 h-4 mb-0.5" />}
                  {m === "SPLIT" && <ChevronDown className="w-4 h-4 mb-0.5" />}
                  {m}
                </button>
              ))}
            </div>

            {payMode === "CASH" && (
              <div className="space-y-1">
                <Input
                  type="number"
                  placeholder="Cash received"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  className="h-9 text-sm"
                />
                {change > 0 && <p className="text-sm text-green-600 font-medium text-center">Change: {formatCurrency(change)}</p>}
              </div>
            )}
            {payMode === "UPI" && (
              <Input placeholder="UPI Reference No." value={upiRef} onChange={(e) => setUpiRef(e.target.value)} className="h-9 text-sm" />
            )}
            {payMode === "CARD" && (
              <Input placeholder="Card Reference No." value={cardRef} onChange={(e) => setCardRef(e.target.value)} className="h-9 text-sm" />
            )}
            {payMode === "SPLIT" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Cash Amount</p>
                  <Input type="number" value={cashSplit || ""} onChange={(e) => setCashSplit(parseFloat(e.target.value) || 0)} className="h-8 text-sm" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">UPI Amount</p>
                  <Input type="number" value={upiSplit || ""} onChange={(e) => setUpiSplit(parseFloat(e.target.value) || 0)} className="h-8 text-sm" />
                </div>
              </div>
            )}

            <Button
              onClick={submitBill}
              disabled={submitting || cart.length === 0}
              size="xl"
              className="w-full"
            >
              <Printer className="w-5 h-5 mr-2" />
              {submitting ? "Processing..." : `Print Bill · ${formatCurrency(grandTotal)}`}
            </Button>
          </div>
        )}
      </div>

      {/* Hidden print area */}
      <div style={{ display: "none" }}>
        {lastBill && <BillPrint ref={printRef} bill={lastBill} settings={settings || {}} />}
      </div>
    </div>
  );
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("flex justify-between", className)}>
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function ShoppingCartEmpty() {
  return (
    <svg className="w-12 h-12 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );
}

