import { FONT_REGULAR, FONT_BOLD } from "./fonts";
import { addressLines, formatDate, paymentLabel, orderNumber, statusMeta } from "@/lib/orders";

const INK = [26, 18, 32];
const BRAND = [225, 29, 72];
const MUTED = [110, 102, 118];
const LINE = [228, 222, 214];

const money = (paise) =>
  "₹" +
  ((Number(paise) || 0) / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/**
 * Build the invoice PDF for one order and trigger a download.
 * `order` is a row from /api/orders (with order_items -> products -> creator).
 * jsPDF is loaded on demand so it never bloats the normal pages.
 */
export async function downloadInvoice(order) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const autoTable = autoTableModule.default;

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS("DejaVuSans.ttf", FONT_REGULAR);
  doc.addFileToVFS("DejaVuSans-Bold.ttf", FONT_BOLD);
  doc.addFont("DejaVuSans.ttf", "DejaVu", "normal");
  doc.addFont("DejaVuSans-Bold.ttf", "DejaVu", "bold");

  const W = doc.internal.pageSize.getWidth();
  const M = 16;
  const set = (size, style = "normal", color = INK) => {
    doc.setFont("DejaVu", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };

  // ── Header ────────────────────────────────────────────────
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, 34, "F");
  doc.setFillColor(...BRAND);
  doc.rect(0, 34, W, 1.4, "F");
  set(20, "bold", [246, 239, 230]);
  doc.text("Creator Studio", M, 21);
  set(22, "bold", [246, 239, 230]);
  doc.text("INVOICE", W - M, 21, { align: "right" });

  // ── Meta + billed to ──────────────────────────────────────
  let y = 48;
  const label = (t, x, yy) => {
    set(8, "bold", MUTED);
    doc.text(t.toUpperCase(), x, yy);
  };
  const row = (k, v, x, yy) => {
    set(9, "normal", MUTED);
    doc.text(k, x, yy);
    set(9, "bold");
    doc.text(String(v), x + 30, yy);
  };

  label("Billed to", M, y);
  set(10, "bold");
  const lines = addressLines(order.shipping_address || order.billing_address);
  const billed = lines.length ? lines : [order.customer_name || "Customer", order.email].filter(Boolean);
  let by = y + 6;
  billed.forEach((l, i) => {
    set(i === 0 ? 10 : 9, i === 0 ? "bold" : "normal", i === 0 ? INK : MUTED);
    doc.text(doc.splitTextToSize(String(l), 80), M, by);
    by += 5;
  });

  const mx = W - M - 72;
  label("Invoice details", mx, y);
  row("Invoice no.", orderNumber(order), mx, y + 6);
  row("Date", formatDate(order.created_at), mx, y + 11.5);
  row("Order status", statusMeta(order.status).label, mx, y + 17);
  row("Payment", paymentLabel(order.payment_method), mx, y + 22.5);
  row("Payment status", String(order.payment_status || "unpaid").replace(/^\w/, (c) => c.toUpperCase()), mx, y + 28);

  // ── Items ────────────────────────────────────────────────
  const items = order.order_items || [];
  autoTable(doc, {
    startY: Math.max(by, y + 36) + 6,
    margin: { left: M, right: M },
    head: [["Item", "Qty", "Unit price", "Amount"]],
    body: items.map((i) => {
      const creator = i.products?.creator?.business_name || i.products?.creator?.display_name;
      const sub = [i.variant_label, creator ? `by ${creator}` : null].filter(Boolean).join(" · ");
      return [
        { content: `${i.product_name || i.products?.name || "Product"}${sub ? `\n${sub}` : ""}` },
        String(i.quantity),
        money(i.unit_price),
        money(i.line_total ?? i.unit_price * i.quantity),
      ];
    }),
    styles: { font: "DejaVu", fontSize: 9, cellPadding: 3.2, textColor: INK, lineColor: LINE, lineWidth: 0 },
    headStyles: { fillColor: [246, 239, 230], textColor: INK, fontStyle: "bold", fontSize: 8.5 },
    alternateRowStyles: { fillColor: [252, 250, 247] },
    columnStyles: {
      0: { cellWidth: "auto" },
      1: { halign: "center", cellWidth: 16 },
      2: { halign: "right", cellWidth: 34 },
      3: { halign: "right", cellWidth: 34, fontStyle: "bold" },
    },
    // grey second line (variant / creator) under the product name
    didParseCell: (d) => {
      // align header cells with their columns (numbers right, qty centred)
      if (d.section === "head") d.cell.styles.halign = d.column.index === 0 ? "left" : d.column.index === 1 ? "center" : "right";
    },
    didDrawCell: (d) => {
      if (d.section === "body") {
        doc.setDrawColor(...LINE);
        doc.line(d.cell.x, d.cell.y + d.cell.height, d.cell.x + d.cell.width, d.cell.y + d.cell.height);
      }
    },
  });

  // ── Totals ───────────────────────────────────────────────
  let ty = doc.lastAutoTable.finalY + 8;
  if (ty > 240) {
    doc.addPage();
    ty = 24;
  }
  const lx = W - M - 78;
  const rx = W - M;
  const totalRow = (k, v, bold = false) => {
    set(bold ? 11 : 9.5, bold ? "bold" : "normal", bold ? INK : MUTED);
    doc.text(k, lx, ty);
    set(bold ? 11 : 9.5, "bold");
    doc.text(v, rx, ty, { align: "right" });
    ty += bold ? 8 : 6.2;
  };
  totalRow("Subtotal", money(order.subtotal));
  totalRow("GST (18%)", money(order.tax_amount));
  if (Number(order.shipping_amount) > 0) totalRow("Shipping", money(order.shipping_amount));
  else if (items.some((i) => i.products?.type === "physical")) totalRow("Shipping", "Free");
  if (Number(order.discount_amount) > 0) totalRow("Discount", "−" + money(order.discount_amount));
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.4);
  doc.line(lx, ty - 3, rx, ty - 3);
  ty += 2;
  totalRow("Total", money(order.total_amount), true);

  // ── Footer ───────────────────────────────────────────────
  const H = doc.internal.pageSize.getHeight();
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.2);
  doc.line(M, H - 22, W - M, H - 22);
  set(8, "normal", MUTED);
  doc.text("Thank you for shopping with Creator Studio.", M, H - 15);
  doc.text("This is a computer-generated invoice and does not require a signature.", M, H - 10.5);

  doc.save(`Invoice-${orderNumber(order)}.pdf`);
}
