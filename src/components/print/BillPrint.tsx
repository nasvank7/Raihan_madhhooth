"use client";
import React, { forwardRef } from "react";
import { formatDateTime } from "@/lib/utils";

interface BillItem {
  name: string;
  quantity: number;
  rate: number;
  amount: number;
  gstPercent: number;
}

interface BillData {
  billNumber: string;
  tokenNumber?: number;
  date: string;
  cashier: { name: string };
  customerName?: string | null;
  customerMobile?: string | null;
  items: BillItem[];
  subtotal: number;
  discountAmount: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  roundOff: number;
  grandTotal: number;
  paymentMethod: string;
  cashAmount?: number;
  upiAmount?: number;
  upiRef?: string | null;
}

interface Props {
  bill: BillData;
  settings: Record<string, string>;
}

export const BillPrint = forwardRef<HTMLDivElement, Props>(({ bill, settings }, ref) => {
  const name = settings.restaurant_name || "Raihan Restaurant";
  const address = settings.address || "Kerala";
  const phone = settings.phone || "";
  const gstNo = settings.gst_number || "";
  const thankMsg = settings.thank_you_message || "Thank you!";

  return (
    <div
      ref={ref}
      style={{
        width: "80mm",
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#000",
        padding: "4px",
        backgroundColor: "#fff",
      }}
    >
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "6px" }}>
        <div style={{ fontSize: "16px", fontWeight: "bold" }}>{name}</div>
        <div style={{ fontSize: "11px" }}>{address}</div>
        {phone && <div style={{ fontSize: "11px" }}>Tel: {phone}</div>}
        {gstNo && <div style={{ fontSize: "11px" }}>GSTIN: {gstNo}</div>}
      </div>

      <Divider />

      {/* Bill Info */}
      <div style={{ fontSize: "11px" }}>
        <Row2 l="Bill No" r={bill.billNumber} />
        <Row2 l="Date" r={formatDateTime(bill.date)} />
        <Row2 l="Cashier" r={bill.cashier.name} />
        {bill.tokenNumber && <Row2 l="Token" r={`#${bill.tokenNumber}`} />}
        {bill.customerName && <Row2 l="Customer" r={bill.customerName} />}
        {bill.customerMobile && <Row2 l="Mobile" r={bill.customerMobile} />}
      </div>

      <Divider />

      {/* Items header */}
      <div style={{ display: "flex", fontSize: "11px", fontWeight: "bold" }}>
        <span style={{ flex: 2 }}>Item</span>
        <span style={{ width: "28px", textAlign: "center" }}>Qty</span>
        <span style={{ width: "45px", textAlign: "right" }}>Rate</span>
        <span style={{ width: "50px", textAlign: "right" }}>Amt</span>
      </div>
      <Divider dashed />

      {/* Items */}
      {bill.items.map((item, idx) => (
        <div key={idx} style={{ fontSize: "11px", marginBottom: "2px" }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span style={{ flex: 2, lineHeight: 1.2 }}>{item.name}</span>
            <span style={{ width: "28px", textAlign: "center" }}>{item.quantity}</span>
            <span style={{ width: "45px", textAlign: "right" }}>{item.rate.toFixed(0)}</span>
            <span style={{ width: "50px", textAlign: "right" }}>{item.amount.toFixed(2)}</span>
          </div>
          {item.gstPercent > 0 && (
            <div style={{ fontSize: "10px", color: "#555", paddingLeft: "4px" }}>
              GST@{item.gstPercent}% incl.
            </div>
          )}
        </div>
      ))}

      <Divider />

      {/* Totals */}
      <div style={{ fontSize: "11px" }}>
        <Row2 l="Subtotal" r={`${bill.subtotal.toFixed(2)}`} />
        {bill.discountAmount > 0 && <Row2 l="Discount" r={`-${bill.discountAmount.toFixed(2)}`} />}
        {bill.cgst > 0 && <Row2 l="CGST" r={bill.cgst.toFixed(2)} />}
        {bill.sgst > 0 && <Row2 l="SGST" r={bill.sgst.toFixed(2)} />}
        {bill.roundOff !== 0 && <Row2 l="Round Off" r={bill.roundOff.toFixed(2)} />}
      </div>
      <Divider dashed />
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontSize: "14px", margin: "2px 0" }}>
        <span>TOTAL</span>
        <span>Rs.{bill.grandTotal.toFixed(2)}</span>
      </div>
      <Divider />

      {/* Payment */}
      <div style={{ fontSize: "11px" }}>
        <Row2 l="Payment" r={bill.paymentMethod} />
        {bill.paymentMethod === "CASH" && bill.cashAmount && (
          <Row2 l="Cash Paid" r={`Rs.${bill.cashAmount.toFixed(2)}`} />
        )}
        {bill.upiRef && <Row2 l="UPI Ref" r={bill.upiRef} />}
      </div>

      {/* GST Summary */}
      {bill.totalGst > 0 && (
        <>
          <Divider />
          <div style={{ fontSize: "10px" }}>
            <div style={{ fontWeight: "bold", marginBottom: "2px" }}>GST Summary</div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>CGST</span><span>Rs.{bill.cgst.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>SGST</span><span>Rs.{bill.sgst.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
              <span>Total GST</span><span>Rs.{bill.totalGst.toFixed(2)}</span>
            </div>
          </div>
        </>
      )}

      <Divider />
      <div style={{ textAlign: "center", fontSize: "11px", marginTop: "4px" }}>
        <div>{thankMsg}</div>
        <div style={{ marginTop: "4px", fontSize: "10px", color: "#555" }}>Powered by Raihan POS</div>
      </div>
    </div>
  );
});

BillPrint.displayName = "BillPrint";

function Divider({ dashed }: { dashed?: boolean }) {
  return (
    <div style={{
      borderTop: dashed ? "1px dashed #000" : "1px solid #000",
      margin: "3px 0",
    }} />
  );
}

function Row2({ l, r }: { l: string; r: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1px" }}>
      <span>{l}:</span>
      <span style={{ fontWeight: "500" }}>{r}</span>
    </div>
  );
}
