"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, CreditCard, Landmark, Smartphone, X } from "lucide-react";

type PaymentMethod = "upi" | "card" | "netbanking";
type CheckoutStatus = "ready" | "processing" | "complete";

const methods = [
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "card", label: "Card", icon: CreditCard },
  { id: "netbanking", label: "Net banking", icon: Landmark },
] as const;

export default function PaymentCheckout({ title, guests, price, onClose }: {
  title: string;
  guests: number;
  price: number;
  onClose: () => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [status, setStatus] = useState<CheckoutStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const total = price * guests;

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const startPayment = () => {
    if (status !== "ready") return;
    setStatus("processing");
    // Replace this test-only transition with a server-created order and verified gateway response.
    timer.current = setTimeout(() => {
      setStatus("complete");
      timer.current = null;
    }, 1100);
  };

  return (
    <section className="payment-checkout" id="payment-checkout" aria-label="Payment checkout">
      <div className="payment-checkout__top"><span>TEST MODE</span><button type="button" onClick={onClose} aria-label="Close checkout"><X size={18} /></button></div>
      {status === "complete" ? (
        <div className="payment-checkout__success" role="status">
          <CheckCircle2 size={40} />
          <h3>Checkout complete</h3>
          <p>Test payment finished. Your seat request is reviewed separately by the organizer.</p>
          <button type="button" onClick={onClose}>Done</button>
        </div>
      ) : (
        <>
          <h3>Order summary</h3>
          <p className="payment-checkout__event">{title}</p>
          <div className="payment-checkout__line"><span>{guests} {guests === 1 ? "guest" : "guests"} × ₹{price.toLocaleString("en-IN")}</span><strong>₹{total.toLocaleString("en-IN")}</strong></div>
          <p className="payment-checkout__label">Choose payment method</p>
          <div className="payment-checkout__methods" role="group" aria-label="Payment method">
            {methods.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={method === id ? "is-selected" : ""} aria-pressed={method === id} onClick={() => setMethod(id)} disabled={status === "processing"}><Icon size={18} />{label}</button>)}
          </div>
          <div className="payment-checkout__total"><span>Total</span><strong>₹{total.toLocaleString("en-IN")}</strong></div>
          <button type="button" className="payment-checkout__pay" onClick={startPayment} disabled={status === "processing"}>{status === "processing" ? "Processing…" : total > 0 ? `Pay ₹${total.toLocaleString("en-IN")}` : "Continue"}</button>
        </>
      )}
    </section>
  );
}
