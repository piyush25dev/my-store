"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ProgressSteps } from "./components/progress-steps";
import { ContactForm } from "./components/contact-form";
import { PaymentMethod } from "./components/payment-method";
import { OrderSummary } from "./components/order-summary";
import { ThankYouModal } from "./components/thank-you-modal";
import { useCart } from "@/lib/hooks/useCart";
import { getAccessToken } from "@/lib/utils/getAccessToken";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, totals, itemCount, loading: cartLoading, order, reload } = useCart();
  const [placedOrder, setPlacedOrder] = useState(null);
  const placedItemCount = useRef(0);

  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("card");
    const [submitError, setSubmitError] = useState(null);

  const [formData, setFormData] = useState({
    email: "",
    phone: "",
    name: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    cardNumber: "",
    cardExpiry: "",
    cardCvc: "",
    cardName: "",
  });

  // Redirect if cart is empty
  useEffect(() => {
    if (!cartLoading && cart.length === 0 && !placedOrder) {
      router.replace("/cart");
    }
  }, [cart, cartLoading, placedOrder, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    setProcessing(true);

    try {
      // Validate form
      const requiredFields = [
        "name",
        "email",
        "phone",
        "address",
        "city",
        "state",
        "pincode",
      ];
      const missingFields = requiredFields.filter((field) => !formData[field]);

      if (missingFields.length > 0) {
        throw new Error(
          `Please fill in all required fields: ${missingFields.join(", ")}`,
        );
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        throw new Error("Please enter a valid email address");
      }

      // Validate phone (basic check for Indian numbers)
      if (!/^\d{10}$/.test(formData.phone.replace(/\D/g, ""))) {
        throw new Error("Please enter a valid 10-digit phone number");
      }

      // Validate pincode
      if (!/^\d{6}$/.test(formData.pincode)) {
        throw new Error("Please enter a valid 6-digit pincode");
      }

      // Validate card details if card payment is selected
      if (paymentMethod === "card") {
        if (!formData.cardNumber || !formData.cardExpiry || !formData.cardCvc) {
          throw new Error("Please fill in all card details");
        }

        // Basic card validation
        const cardNum = formData.cardNumber.replace(/\s/g, "");
        if (!/^\d{13,19}$/.test(cardNum)) {
          throw new Error("Please enter a valid card number");
        }

        if (!/^\d{2}\/\d{2}$/.test(formData.cardExpiry)) {
          throw new Error("Expiry should be in MM/YY format");
        }

        if (!/^\d{3,4}$/.test(formData.cardCvc)) {
          throw new Error("Please enter a valid CVV/CVC");
        }
      }

      if (!cart || cart.length === 0) {
        throw new Error("Your cart is empty.");
      }
      if (!order?.id) {
        throw new Error("We couldn't find your cart. Please go back and try again.");
      }

      // Prices are NOT sent: the server re-prices everything from the database
      // and converts this cart into the placed order.
      const token = await getAccessToken().catch(() => null);
      if (!token) throw new Error("Please sign in again to place your order.");

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cartOrderId: order.id,
          shippingAddress: {
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            address: formData.address,
            city: formData.city,
            state: formData.state,
            pincode: formData.pincode,
            country: formData.country,
          },
          // Card details are never sent anywhere; only the chosen method is.
          paymentInfo: { method: paymentMethod },
        }),
      });

      if (response.status === 401) throw new Error("Session expired. Please sign in again.");
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Order creation failed (${response.status})`);
      }

      placedItemCount.current = itemCount;
      setPlacedOrder(result.order);
      await reload(); // the cart is now an order, so the cart/badge empty out
      setProcessing(false);
    } catch (error) {
      setSubmitError(
        error.message || "Failed to process order. Please try again.",
      );
      setProcessing(false);
    }
  };

  // Loading state
  if (cartLoading) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-stone-900 mx-auto" />
          <p className="text-sm text-stone-600">Loading your checkout...</p>
        </div>
      </div>
    );
  }

  // Empty cart redirect handled above, but guard just in case
  if (cart.length === 0 && !placedOrder) {
    return null;
  }

  return (
    <div className="container-page py-8 sm:py-10">
      <button
        type="button"
        onClick={() => router.push("/cart")}
        className="group mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
        Back to cart
      </button>

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <ProgressSteps currentStep={2} />

            {submitError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                {submitError}
              </div>
            )}

            <ContactForm formData={formData} setFormData={setFormData} />
            <PaymentMethod
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
              formData={formData}
              setFormData={setFormData}
            />
          </div>

          <div>
            <OrderSummary items={cart} totals={totals} loading={processing} />
          </div>
        </div>
      </form>

      <ThankYouModal
        open={Boolean(placedOrder)}
        order={placedOrder}
        itemCount={placedItemCount.current}
        paymentMethod={paymentMethod}
      />
    </div>
  );
}
