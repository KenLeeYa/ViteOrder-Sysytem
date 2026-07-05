import { CreditCard, Eye, XCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { formatTime, todayInputValue } from "../lib/dates";
import { orderTypeLabel, statusLabel } from "../lib/labels";
import { formatMoney } from "../lib/money";
import { useStore } from "../lib/store";
import type { OrderStatus, OrderType } from "../lib/types";

const tabs: Array<OrderStatus | "ALL"> = ["ALL", "PENDING", "PREPARING", "READY", "COMPLETED", "CANCELLED", "VOIDED"];

function orderTypeClass(type: OrderType) {
  return `order-type-text ${type.toLowerCase()}`;
}

export function OrdersPage() {
  const { currentUser, data, cancelOrder } = useStore();
  const [active, setActive] = useState<OrderStatus | "ALL">("ALL");
  const today = todayInputValue();
  const orders = data.orders
    .filter((order) => order.createdAt && todayInputValue(new Date(order.createdAt)) === today)
    .filter((order) => active === "ALL" || order.status === active);
  const canCancel = currentUser?.role === "OWNER" || currentUser?.role === "MANAGER" || currentUser?.role === "STAFF";
  const paymentMethodLabel = (methodId?: string) => data.store.paymentMethods.find((method) => method.id === methodId)?.label || methodId || "";

  function cancelWithPin(orderId: string) {
    const order = data.orders.find((candidate) => candidate.id === orderId);
    if (order?.status === "COMPLETED") {
      const pin = window.prompt("已完成訂單需輸入 4 位數取消 PIN");
      if (pin !== data.store.cancelPin) {
        window.alert("PIN 錯誤，未取消訂單。");
        return;
      }
    }
    cancelOrder(orderId, "取消訂單");
  }

  return (
    <section>
      <PageHeader title="今日訂單" eyebrow="Orders" />
      <div className="tabs">
        {tabs.map((tab) => (
          <button key={tab} className={active === tab ? "active" : ""} onClick={() => setActive(tab)}>
            {tab === "ALL" ? "全部" : statusLabel[tab]}
          </button>
        ))}
      </div>
      <div className="order-list">
        {orders.length === 0 && <p className="empty-state">目前沒有訂單</p>}
        {orders.map((order) => (
          <article className="order-card" key={order.id}>
            <div className="order-topline">
              <div>
                <strong>#{order.orderNo}</strong>
                <span><b className={orderTypeClass(order.orderType)}>{orderTypeLabel[order.orderType]}</b> · {formatTime(order.createdAt)} · {order.source}</span>
              </div>
              <span className={`status-pill ${order.status.toLowerCase()}`}>{statusLabel[order.status]} · {order.paidAt ? "已結帳" : "未結帳"}</span>
            </div>
            <p>{order.items.map((item) => `${item.productNameZhSnapshot} x${item.quantity}`).join("、")}</p>
            {!order.paidAt && order.requestedPaymentMethod && <p className="note-box">客戶選擇付款：{paymentMethodLabel(order.requestedPaymentMethod)}，待店員確認結帳。</p>}
            {order.note && <p className="note-box">備註：{order.note}</p>}
            <div className="order-actions">
              <strong>{formatMoney(order.finalAmount)}</strong>
              <Link className="icon-link" to={`/orders/${order.id}`} title="查看">
                <Eye size={17} />
                查看
              </Link>
              {!order.paidAt && !["CANCELLED", "VOIDED"].includes(order.status) && (
                <Link className="small-button primary-small" to={`/orders/${order.id}`}>
                  <CreditCard size={16} />
                  結帳
                </Link>
              )}
              {canCancel && !["CANCELLED", "VOIDED"].includes(order.status) && (
                <button className="small-button danger" onClick={() => cancelWithPin(order.id)}>
                  <XCircle size={16} />
                  取消
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
