import { CheckCircle2, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { orderTypeLabel, paymentLabel, statusLabel } from "../lib/labels";
import { cashChange, clampDiscount, formatMoney } from "../lib/money";
import { useStore } from "../lib/store";
import type { PaymentMethod } from "../lib/types";

const discountPresets = [
  { label: "9折", rate: 0.9 },
  { label: "8折", rate: 0.8 },
  { label: "7折", rate: 0.7 },
  { label: "免折扣", rate: 1 },
];

export function OrderDetailPage() {
  const { id } = useParams();
  const { currentUser, data, checkoutOrder, cancelOrder } = useStore();
  const order = data.orders.find((candidate) => candidate.id === id);
  const navigate = useNavigate();
  const [discountAmount, setDiscountAmount] = useState(0);
  const activePaymentMethods = (data.store.paymentMethods || []).filter((method) => method.isActive && method.availableInPos !== false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(activePaymentMethods[0]?.id || "CASH");
  const [receivedAmount, setReceivedAmount] = useState(order?.finalAmount || 0);
  const finalAmount = useMemo(() => (order ? order.totalAmount - clampDiscount(discountAmount, order.totalAmount) : 0), [discountAmount, order]);

  if (!order) {
    return (
      <section>
        <PageHeader title="找不到訂單" />
        <Link to="/orders">回訂單列表</Link>
      </section>
    );
  }

  const payment = data.payments.find((candidate) => candidate.orderId === order.id);
  const isCancelled = ["CANCELLED", "VOIDED"].includes(order.status);
  const isPaid = Boolean(order.paidAt);
  const canCancel = currentUser?.role === "OWNER" || currentUser?.role === "MANAGER" || currentUser?.role === "STAFF";
  const paymentMethodLabel = (method: string) => data.store.paymentMethods?.find((item) => item.id === method)?.label || paymentLabel[method] || method;

  function applyDiscountRate(rate: number) {
    if (!order) return;
    const nextDiscount = Math.round(order.totalAmount * (1 - rate));
    setDiscountAmount(nextDiscount);
    setReceivedAmount(order.totalAmount - nextDiscount);
  }

  function completeCheckout() {
    checkoutOrder(order!.id, { discountAmount, paymentMethod, receivedAmount });
    navigate("/orders");
  }

  function cancelWithPin() {
    if (!order) return;
    if (order.status === "COMPLETED") {
      const pin = window.prompt("已完成訂單需輸入 4 位數取消 PIN");
      if (pin !== data.store.cancelPin) {
        window.alert("PIN 錯誤，未取消訂單。");
        return;
      }
    }
    cancelOrder(order.id, "訂單取消");
  }

  return (
    <section>
      <PageHeader title={`訂單 #${order.orderNo}`} eyebrow={`${orderTypeLabel[order.orderType]} · ${statusLabel[order.status]}`}>
        <Link className="secondary-button" to="/orders">回列表</Link>
      </PageHeader>
      <div className="two-column detail-grid">
        <div className="panel">
          <h2>品項</h2>
          <div className="list-table">
            {order.items.map((item) => (
              <div className="row" key={item.id}>
                <span>
                  {item.productNameZhSnapshot}
                  {item.note && <em> / {item.note}</em>}
                </span>
                <strong>x{item.quantity}</strong>
                <em>{formatMoney(item.subtotal)}</em>
              </div>
            ))}
          </div>
          {order.note && <p className="note-box">{order.note}</p>}
          <div className="totals">
            <span>原始金額 <strong>{formatMoney(order.totalAmount)}</strong></span>
            <span>折扣 <strong>{formatMoney(order.discountAmount)}</strong></span>
            <span>應收 <strong>{formatMoney(order.finalAmount)}</strong></span>
            <span>付款狀態 <strong>{isPaid ? "已結帳" : "未結帳"}</strong></span>
          </div>
          {payment && (
            <p className="note-box">
              付款：{paymentMethodLabel(payment.method)}，收款 {formatMoney(payment.receivedAmount || payment.amount)}，找零 {formatMoney(payment.changeAmount || 0)}
            </p>
          )}
          {!payment && order.requestedPaymentMethod && <p className="note-box">客戶選擇付款：{paymentMethodLabel(order.requestedPaymentMethod)}，待店員確認結帳。</p>}
        </div>
        <div className="panel">
          <h2>結帳</h2>
          {!isPaid && !isCancelled && (
            <div className="checkout-box">
              <div>
                <span className="field-title">折扣模組</span>
                <div className="segmented wrap">
                  {discountPresets.map((preset) => (
                    <button key={preset.label} onClick={() => applyDiscountRate(preset.rate)}>
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <label>
                折扣金額
                <input type="number" min={0} max={order.totalAmount} value={discountAmount} onChange={(event) => setDiscountAmount(Number(event.target.value))} />
              </label>
              <div className="segmented wrap">
                {activePaymentMethods.map((method) => (
                  <button key={method.id} className={paymentMethod === method.id ? "active" : ""} onClick={() => setPaymentMethod(method.id)}>
                    {method.label}
                  </button>
                ))}
              </div>
              {paymentMethod === "CASH" && (
                <label>
                  收到現金
                  <input type="number" min={finalAmount} value={receivedAmount} onChange={(event) => setReceivedAmount(Number(event.target.value))} />
                </label>
              )}
              <div className="totals emphasized">
                <span>應收 <strong>{formatMoney(finalAmount)}</strong></span>
                <span>找零 <strong>{formatMoney(paymentMethod === "CASH" ? cashChange(receivedAmount, finalAmount) : 0)}</strong></span>
              </div>
              <button className="primary-button wide" disabled={paymentMethod === "CASH" && receivedAmount < finalAmount} onClick={completeCheckout}>
                <CheckCircle2 size={18} />
                完成結帳
              </button>
            </div>
          )}
          {isPaid && <p className="note-box">此訂單已完成結帳，廚房流程請至廚房看板操作。</p>}
          {canCancel && !["CANCELLED", "VOIDED"].includes(order.status) && (
            <button className="danger-button wide" onClick={cancelWithPin}>
              <XCircle size={17} />
              取消訂單
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
