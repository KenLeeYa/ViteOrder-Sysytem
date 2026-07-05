import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PageHeader } from "../components/PageHeader";
import { formatTime } from "../lib/dates";
import { orderTypeLabel, statusLabel } from "../lib/labels";
import { useStore } from "../lib/store";
import type { OrderStatus, OrderType } from "../lib/types";

const columns: OrderStatus[] = ["PENDING", "PREPARING", "READY"];

function orderTypeClass(type: OrderType) {
  return `order-type-text ${type.toLowerCase()}`;
}

export function KitchenPage() {
  const { data, updateOrderStatus } = useStore();

  return (
    <section>
      <PageHeader title="廚房看板" eyebrow="Kitchen Display" />
      <div className="kitchen-board">
        {columns.map((status) => (
          <div className="kitchen-column" key={status}>
            <h2>{statusLabel[status]}</h2>
            {data.orders.filter((order) => order.status === status).map((order) => (
              <article className="kitchen-ticket" key={order.id}>
                <div className="order-topline">
                  <strong>#{order.orderNo}</strong>
                  <span><b className={orderTypeClass(order.orderType)}>{orderTypeLabel[order.orderType]}</b> · {formatTime(order.createdAt)}</span>
                </div>
                <ul>
                  {order.items.map((item) => (
                    <li key={item.id}>
                      <strong>{item.quantity}x</strong> {item.productNameZhSnapshot}
                      {item.note && <span> / {item.note}</span>}
                    </li>
                  ))}
                </ul>
                {order.note && <p className="note-box">備註：{order.note}</p>}
                {status === "PENDING" && (
                  <button className="small-button primary-small" onClick={() => updateOrderStatus(order.id, "PREPARING")}>
                    <ArrowRight size={16} />
                    開始製作
                  </button>
                )}
                {status === "PREPARING" && (
                  <button className="small-button primary-small" onClick={() => updateOrderStatus(order.id, "READY")}>
                    <ArrowRight size={16} />
                    標記可取餐
                  </button>
                )}
                {status === "READY" && (
                  <button className="small-button primary-small" onClick={() => updateOrderStatus(order.id, "COMPLETED")}>
                    <CheckCircle2 size={16} />
                    完成
                  </button>
                )}
              </article>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
