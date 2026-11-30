"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  Download,
  FileDown,
  Filter,
  Loader2,
  Package,
  Search,
  Truck,
  Eye,
  Receipt,
} from "lucide-react";
import { getAccessToken } from "@/lib/utils/getAccessToken";
import { formatPrice } from "@/lib/pricing";
import {
  addressLines,
  formatDate,
  orderNumber,
  orderTitle,
  paymentLabel,
  statusKey,
  statusMeta,
} from "@/lib/orders";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const STATUS_ICON = {
  delivered: CheckCircle,
  completed: CheckCircle,
  shipped: Truck,
  in_transit: Truck,
  cancelled: AlertCircle,
  refunded: AlertCircle,
};
const TYPE_LABEL = { digital: "Digital", physical: "Physical", service: "Service" };

function StatusBadge({ status, className = "" }) {
  const meta = statusMeta(status);
  const Icon = STATUS_ICON[statusKey(status)] || Package;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${meta.tone} ${className}`}>
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportCsv(orders) {
  const rows = [
    ["Order number", "Date", "Status", "Items", "Subtotal (INR)", "GST (INR)", "Shipping (INR)", "Total (INR)", "Payment method", "Products"],
    ...orders.map((o) => [
      orderNumber(o),
      formatDate(o.created_at),
      statusMeta(o.status).label,
      o.order_items?.length || 0,
      (o.subtotal / 100).toFixed(2),
      (o.tax_amount / 100).toFixed(2),
      (o.shipping_amount / 100).toFixed(2),
      (o.total_amount / 100).toFixed(2),
      paymentLabel(o.payment_method),
      (o.order_items || []).map((i) => `${i.product_name} x${i.quantity}`).join("; "),
    ]),
  ];
  // BOM so Excel reads the ₹-free UTF-8 text correctly
  const blob = new Blob(["\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function OrderDetailsDialog({ order, onClose, onInvoice, invoiceBusy }) {
  if (!order) return null;
  const items = order.order_items || [];
  const address = addressLines(order.shipping_address);
  const hasPhysical = items.some((i) => i.products?.type === "physical");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] w-[95vw] max-w-2xl overflow-y-auto rounded-3xl p-0">
        <div className="border-b border-stone-200 p-6 pr-14">
          <DialogTitle className="text-xl font-bold sm:text-2xl">Order #{orderNumber(order)}</DialogTitle>
          <DialogDescription className="mt-1">Placed on {formatDate(order.created_at, true)}</DialogDescription>
          <div className="mt-3 flex flex-wrap gap-2">
            <StatusBadge status={order.status} />
            <span className="inline-flex items-center rounded-full bg-stone-100 px-3 py-1 text-xs font-medium capitalize text-stone-700">
              Payment: {order.payment_status || "unpaid"}
            </span>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <section aria-label="Items">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-stone-500">Items</h3>
            <ul className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200">
              {items.map((item) => {
                const creator = item.products?.creator?.business_name || item.products?.creator?.display_name;
                return (
                  <li key={item.id} className="flex items-start justify-between gap-4 p-4">
                    <div className="min-w-0">
                      <p className="font-medium text-stone-900">{item.product_name || item.products?.name}</p>
                      <p className="mt-0.5 text-sm text-stone-500">
                        {[TYPE_LABEL[item.products?.type], item.variant_label, creator && `by ${creator}`].filter(Boolean).join(" · ")}
                      </p>
                      <p className="mt-1 text-sm text-stone-500">
                        {item.quantity} × {formatPrice(item.unit_price)}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold text-stone-900">{formatPrice(item.line_total ?? item.unit_price * item.quantity)}</p>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="grid gap-6 sm:grid-cols-2">
            <section aria-label="Payment summary">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-stone-500">Payment summary</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-stone-500">GST (18%)</dt><dd>{formatPrice(order.tax_amount)}</dd></div>
                {hasPhysical && (
                  <div className="flex justify-between"><dt className="text-stone-500">Shipping</dt><dd>{order.shipping_amount > 0 ? formatPrice(order.shipping_amount) : "Free"}</dd></div>
                )}
                {order.discount_amount > 0 && (
                  <div className="flex justify-between"><dt className="text-stone-500">Discount</dt><dd>−{formatPrice(order.discount_amount)}</dd></div>
                )}
                <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-bold">
                  <dt>Total</dt><dd>{formatPrice(order.total_amount)}</dd>
                </div>
                <div className="flex justify-between pt-1"><dt className="text-stone-500">Method</dt><dd>{paymentLabel(order.payment_method)}</dd></div>
              </dl>
            </section>

            <section aria-label="Billing and shipping">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-stone-500">{hasPhysical ? "Ship to" : "Billed to"}</h3>
              {address.length ? (
                <address className="space-y-0.5 text-sm not-italic text-stone-700">
                  {address.map((l, i) => (
                    <p key={i} className={i === 0 ? "font-medium text-stone-900" : ""}>{l}</p>
                  ))}
                </address>
              ) : (
                <p className="text-sm text-stone-500">No address on file.</p>
              )}
            </section>
          </div>

          <div className="flex flex-col gap-3 border-t border-stone-200 pt-5 sm:flex-row sm:justify-end">
            <button onClick={onClose} className="h-11 rounded-xl border border-stone-300 px-5 text-sm font-medium transition hover:bg-stone-100">
              Close
            </button>
            <button
              onClick={() => onInvoice(order)}
              disabled={invoiceBusy}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-cream transition hover:bg-brand disabled:opacity-60"
            >
              {invoiceBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
              Download invoice
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [expanded, setExpanded] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [invoiceBusyId, setInvoiceBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await getAccessToken();
      const res = await fetch("/api/orders", { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to load orders");
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleInvoice(order) {
    setInvoiceBusyId(order.id);
    setNotice(null);
    try {
      const { downloadInvoice } = await import("@/lib/invoice/generateInvoice");
      await downloadInvoice(order);
    } catch (err) {
      console.error("Invoice error:", err);
      setNotice("We couldn't create the invoice. Please try again.");
    } finally {
      setInvoiceBusyId(null);
    }
  }

  const statusOptions = useMemo(() => {
    const present = [...new Set(orders.map((o) => statusKey(o.status)))];
    return [{ value: "all", label: "All orders" }, ...present.map((k) => ({ value: k, label: statusMeta(k).label }))];
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "all" && statusKey(o.status) !== status) return false;
      if (!q) return true;
      const hay = [orderNumber(o), ...(o.order_items || []).map((i) => i.product_name)].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [orders, query, status]);

  const totalSpent = orders
    .filter((o) => statusMeta(o.status).group !== "closed")
    .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
  const deliveredCount = orders.filter((o) => statusMeta(o.status).group === "done").length;
  const detailOrder = orders.find((o) => o.id === detailId) || null;

  const Header = (
    <div>
      <h1 className="text-3xl font-bold text-stone-900">Your Orders</h1>
      <p className="mt-1 text-stone-600">Manage and track all your purchases</p>
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        {Header}
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-10 w-10 animate-spin text-stone-400" aria-label="Loading orders" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        {Header}
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 py-12 text-center">
          <AlertCircle className="mx-auto mb-3 h-12 w-12 text-red-600" />
          <p className="font-medium text-red-600">{error}</p>
          <button onClick={loadOrders} className="mt-4 rounded-lg bg-ink px-4 py-2 text-cream hover:bg-brand">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {Header}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-rose-200/60 bg-gradient-to-br from-rose-50 to-rose-100 p-6">
          <p className="text-sm font-medium text-rose-600">Total Orders</p>
          <p className="mt-2 text-3xl font-bold text-rose-900">{orders.length}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200/60 bg-gradient-to-br from-emerald-50 to-emerald-100 p-6">
          <p className="text-sm font-medium text-emerald-600">Total Spent</p>
          <p className="mt-2 text-3xl font-bold text-emerald-900">{formatPrice(totalSpent)}</p>
        </div>
        <div className="rounded-2xl border border-amber-200/60 bg-gradient-to-br from-amber-50 to-amber-100 p-6">
          <p className="text-sm font-medium text-amber-600">Delivered</p>
          <p className="mt-2 text-3xl font-bold text-amber-900">{deliveredCount}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200/60 bg-white p-4 shadow-sm sm:p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="relative block">
            <span className="sr-only">Search orders</span>
            <Search className="absolute left-3 top-3 h-5 w-5 text-stone-400" />
            <input
              type="search"
              placeholder="Search by product or order number…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-stone-50 py-2.5 pl-10 pr-4 outline-none focus:ring-2 focus:ring-ring/30"
            />
          </label>

          <label className="relative block">
            <span className="sr-only">Filter by status</span>
            <Filter className="absolute left-3 top-3 h-5 w-5 text-stone-400" />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full cursor-pointer appearance-none rounded-lg border border-stone-300 bg-stone-50 py-2.5 pl-10 pr-10 outline-none focus:ring-2 focus:ring-ring/30"
            >
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-stone-400" />
          </label>

          <button
            onClick={() => exportCsv(filtered)}
            disabled={filtered.length === 0}
            className="flex items-center justify-center gap-2 rounded-lg bg-ink py-2.5 text-cream transition hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-5 w-5" />
            Export orders (CSV)
          </button>
        </div>
      </div>

      {notice && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{notice}</p>
      )}

      <div className="space-y-4">
        {filtered.length > 0 ? (
          filtered.map((order) => {
            const isOpen = expanded === order.id;
            const items = order.order_items || [];
            const busy = invoiceBusyId === order.id;
            return (
              <div key={order.id} className="overflow-hidden rounded-2xl border border-stone-200/60 bg-white shadow-sm transition-shadow hover:shadow-md">
                <button
                  onClick={() => setExpanded(isOpen ? null : order.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between p-4 transition hover:bg-stone-50 sm:p-6"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4 text-left">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-400 to-rose-600">
                      <Package className="h-6 w-6 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-stone-900">{orderTitle(order)}</p>
                      <p className="mt-1 text-sm text-stone-600">
                        #{orderNumber(order)} • {formatDate(order.created_at)} • {items.length} {items.length === 1 ? "item" : "items"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pl-3 sm:gap-4">
                    <div className="flex flex-col items-end gap-1">
                      <p className="font-semibold text-stone-900">{formatPrice(order.total_amount)}</p>
                      <StatusBadge status={order.status} />
                    </div>
                    <ChevronDown className={`h-5 w-5 text-stone-400 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                  </div>
                </button>

                {isOpen && (
                  <div className="space-y-4 border-t border-stone-200 bg-stone-50 px-4 py-4 sm:px-6">
                    <ul className="space-y-2">
                      {items.map((i) => (
                        <li key={i.id} className="flex justify-between gap-4 text-sm">
                          <span className="min-w-0 truncate text-stone-700">
                            {i.product_name || i.products?.name}
                            {i.variant_label ? <span className="text-stone-500"> · {i.variant_label}</span> : null}
                            <span className="text-stone-500"> × {i.quantity}</span>
                          </span>
                          <span className="shrink-0 font-medium text-stone-900">{formatPrice(i.line_total ?? i.unit_price * i.quantity)}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row">
                      <button
                        onClick={() => setDetailId(order.id)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 font-medium text-stone-900 transition hover:bg-stone-100"
                      >
                        <Eye className="h-4 w-4" /> View details
                      </button>
                      <button
                        onClick={() => handleInvoice(order)}
                        disabled={busy}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 font-medium text-cream transition hover:bg-brand disabled:opacity-60"
                      >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Receipt className="h-4 w-4" />}
                        {busy ? "Preparing…" : "Download invoice"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="rounded-2xl border border-stone-200/60 bg-white py-12 text-center">
            <Package className="mx-auto mb-3 h-12 w-12 text-stone-400" />
            <p className="font-medium text-stone-600">{orders.length ? "No orders match your search" : "You haven't placed any orders yet"}</p>
            <p className="mt-1 text-sm text-stone-500">{orders.length ? "Try adjusting your search or filters" : "Orders you place will show up here."}</p>
          </div>
        )}
      </div>

      <OrderDetailsDialog
        order={detailOrder}
        onClose={() => setDetailId(null)}
        onInvoice={handleInvoice}
        invoiceBusy={detailOrder ? invoiceBusyId === detailOrder.id : false}
      />
    </div>
  );
}
