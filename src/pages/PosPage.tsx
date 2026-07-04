import { Minus, Plus, Send, ShoppingBag, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { orderTypeLabel } from "../lib/labels";
import { formatMoney, itemSubtotal } from "../lib/money";
import { useStore } from "../lib/store";
import type { OrderType } from "../lib/types";

type CartLine = { productId: string; quantity: number; note: string };

export function PosPage() {
  const { data, createOrder } = useStore();
  const activeCategories = data.categories.filter((category) => category.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const [categoryId, setCategoryId] = useState(activeCategories[0]?.id || "");
  const [orderType, setOrderType] = useState<OrderType>("TAKEOUT");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderNote, setOrderNote] = useState("");
  const [submitError, setSubmitError] = useState("");
  const navigate = useNavigate();
  const products = data.products.filter((product) => product.isActive && product.categoryId === categoryId).sort((a, b) => a.sortOrder - b.sortOrder);
  const cartTotal = useMemo(
    () => cart.reduce((sum, line) => {
      const product = data.products.find((candidate) => candidate.id === line.productId);
      return sum + (product ? itemSubtotal(product.price, line.quantity) : 0);
    }, 0),
    [cart, data.products],
  );

  function addProduct(productId: string) {
    setSubmitError("");
    setCart((current) => {
      const existing = current.find((line) => line.productId === productId);
      if (existing) return current.map((line) => (line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line));
      return [...current, { productId, quantity: 1, note: "" }];
    });
  }

  function changeQuantity(productId: string, delta: number) {
    setCart((current) =>
      current
        .map((line) => (line.productId === productId ? { ...line, quantity: Math.max(1, line.quantity + delta) } : line))
        .filter((line) => line.quantity > 0),
    );
  }

  function toggleLineNote(productId: string, label: string) {
    setCart((current) =>
      current.map((line) => {
        if (line.productId !== productId) return line;
        const notes = line.note.split("、").map((note) => note.trim()).filter(Boolean);
        const nextNotes = notes.includes(label) ? notes.filter((note) => note !== label) : [...notes, label];
        return { ...line, note: nextNotes.join("、") };
      }),
    );
  }

  function submit() {
    if (cart.length === 0) return;
    setSubmitError("");
    try {
      const order = createOrder({
        orderType,
        source: "STAFF",
        note: orderNote,
        items: cart.map((line) => ({ productId: line.productId, quantity: line.quantity, note: line.note })),
      });
      setCart([]);
      setOrderNote("");
      navigate(`/orders/${order.id}`);
    } catch {
      setSubmitError("送出訂單失敗，請重新整理後再試一次。");
    }
  }

  return (
    <section className="pos-layout">
      <div>
        <PageHeader title="POS 點餐" eyebrow="Staff Order Entry" />
        <div className="segmented">
          {(Object.keys(orderTypeLabel) as OrderType[]).map((type) => (
            <button key={type} className={orderType === type ? "active" : ""} onClick={() => setOrderType(type)}>
              {orderTypeLabel[type]}
            </button>
          ))}
        </div>
        <div className="tabs">
          {activeCategories.map((category) => (
            <button key={category.id} className={categoryId === category.id ? "active" : ""} onClick={() => setCategoryId(category.id)}>
              {category.nameZh}
            </button>
          ))}
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <button className="product-card" key={product.id} onClick={() => addProduct(product.id)}>
              {product.imageUrl && <img src={product.imageUrl} alt={product.nameZh} />}
              <span>{product.nameZh}</span>
              <em>{product.nameVi}</em>
              <strong>{formatMoney(product.price)}</strong>
            </button>
          ))}
        </div>
      </div>
      <aside className="cart-panel">
        <div className="cart-title">
          <h2>購物車</h2>
          <span>{cart.length} 項</span>
        </div>
        <div className="cart-lines">
          {cart.length === 0 && <p className="muted">點選商品加入訂單</p>}
          {cart.map((line) => {
            const product = data.products.find((candidate) => candidate.id === line.productId);
            if (!product) return null;
            const noteIds = new Set(
              (data.productNoteGroups || [])
                .filter((group) => group.isActive && group.productIds.includes(product.id))
                .flatMap((group) => group.noteOptionIds),
            );
            const noteOptions = (data.productNoteOptions || [])
              .filter((note) => note.isActive && noteIds.has(note.id))
              .sort((a, b) => a.sortOrder - b.sortOrder);
            const selectedNotes = line.note.split("、").map((note) => note.trim()).filter(Boolean);
            return (
              <div className="cart-line" key={line.productId}>
                <div>
                  <strong>{product.nameZh}</strong>
                  <span>{formatMoney(product.price)} · 小計 {formatMoney(itemSubtotal(product.price, line.quantity))}</span>
                </div>
                <div className="stepper">
                  <button title="減少" onClick={() => changeQuantity(line.productId, -1)}><Minus size={15} /></button>
                  <b>{line.quantity}</b>
                  <button title="增加" onClick={() => changeQuantity(line.productId, 1)}><Plus size={15} /></button>
                  <button title="移除" onClick={() => setCart((current) => current.filter((candidate) => candidate.productId !== line.productId))}><Trash2 size={15} /></button>
                </div>
                {noteOptions.length > 0 && (
                  <div className="quick-notes">
                    {noteOptions.map((note) => (
                      <button
                        key={note.id}
                        className={selectedNotes.includes(note.label) ? "active" : ""}
                        onClick={() => toggleLineNote(line.productId, note.label)}
                      >
                        {note.label}
                      </button>
                    ))}
                  </div>
                )}
                <input placeholder="品項備註" value={line.note} onChange={(event) => setCart((current) => current.map((candidate) => (candidate.productId === line.productId ? { ...candidate, note: event.target.value } : candidate)))} />
              </div>
            );
          })}
        </div>
        <textarea placeholder="訂單備註" value={orderNote} onChange={(event) => setOrderNote(event.target.value)} />
        <div className="cart-total">
          <span>合計</span>
          <strong>{formatMoney(cartTotal)}</strong>
        </div>
        {submitError && <p className="form-error">{submitError}</p>}
        <button className="primary-button wide" disabled={cart.length === 0} onClick={submit}>
          <Send size={18} />
          送出訂單
        </button>
        <a className="secondary-link" href="/menu" target="_blank" rel="noreferrer">
          <ShoppingBag size={16} />
          開啟顧客 QR 菜單
        </a>
      </aside>
    </section>
  );
}
