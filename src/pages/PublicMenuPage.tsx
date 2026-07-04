import { Minus, Plus, Send, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import { orderTypeLabel } from "../lib/labels";
import { formatMoney, itemSubtotal } from "../lib/money";
import { useStore } from "../lib/store";
import type { OrderType } from "../lib/types";

type CartLine = { productId: string; quantity: number; note: string };

export function PublicMenuPage() {
  const { data, createOrder } = useStore();
  const categories = data.categories.filter((category) => category.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [tableNo, setTableNo] = useState("A1");
  const [customerName, setCustomerName] = useState("");
  const [note, setNote] = useState("");
  const [submittedNo, setSubmittedNo] = useState("");
  const [submitError, setSubmitError] = useState("");
  const products = data.products.filter((product) => product.isActive && product.categoryId === categoryId).sort((a, b) => a.sortOrder - b.sortOrder);
  const total = useMemo(
    () => cart.reduce((sum, line) => {
      const product = data.products.find((candidate) => candidate.id === line.productId);
      return sum + (product ? itemSubtotal(product.price, line.quantity) : 0);
    }, 0),
    [cart, data.products],
  );

  function add(productId: string) {
    setSubmittedNo("");
    setSubmitError("");
    setCart((current) => {
      const existing = current.find((line) => line.productId === productId);
      if (existing) return current.map((line) => (line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line));
      return [...current, { productId, quantity: 1, note: "" }];
    });
  }

  function submit() {
    if (cart.length === 0) return;
    setSubmitError("");
    try {
      const order = createOrder({
        orderType,
        source: "QR_MENU",
        tableNo,
        customerName,
        note,
        items: cart,
      });
      setSubmittedNo(order.orderNo);
      setCart([]);
      setNote("");
    } catch {
      setSubmitError("送出訂單失敗，請重新整理後再試一次。");
    }
  }

  function toggleLineNote(productId: string, label: string) {
    setCart((current) =>
      current.map((line) => {
        if (line.productId !== productId) return line;
        const notes = line.note.split("、").map((item) => item.trim()).filter(Boolean);
        const nextNotes = notes.includes(label) ? notes.filter((item) => item !== label) : [...notes, label];
        return { ...line, note: nextNotes.join("、") };
      }),
    );
  }

  return (
    <main className="public-menu">
      <header className="menu-hero">
        <img src="https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=1200&q=80" alt="越式料理桌面" />
        <div>
          <span className="eyebrow">QR Menu</span>
          <h1>{data.store.name}</h1>
        </div>
      </header>
      {submittedNo && <div className="success-banner">訂單已送出：#{submittedNo}，請等待店員確認付款。</div>}
      <section className="public-body">
        <div>
          <div className="segmented">
            {(Object.keys(orderTypeLabel) as OrderType[]).map((type) => (
              <button key={type} className={orderType === type ? "active" : ""} onClick={() => setOrderType(type)}>
                {orderTypeLabel[type]}
              </button>
            ))}
          </div>
          <div className="tabs">
            {categories.map((category) => (
              <button key={category.id} className={categoryId === category.id ? "active" : ""} onClick={() => setCategoryId(category.id)}>
                {category.nameZh}
              </button>
            ))}
          </div>
          <div className="menu-list">
            {products.map((product) => (
              <article className="menu-item" key={product.id}>
                {product.imageUrl && <img src={product.imageUrl} alt={product.nameZh} />}
                <div>
                  <strong>{product.nameZh}</strong>
                  <span>{product.nameVi} · {product.description}</span>
                  <em>{formatMoney(product.price)}</em>
                </div>
                <button className="icon-button filled" title="加入" onClick={() => add(product.id)}>
                  <Plus size={18} />
                </button>
              </article>
            ))}
          </div>
        </div>
        <aside className="cart-panel public-cart">
          <div className="cart-title">
            <h2>我的餐點</h2>
            <ShoppingBag size={20} />
          </div>
          <label>桌號<input value={tableNo} onChange={(event) => setTableNo(event.target.value)} /></label>
          <label>姓名<input value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></label>
          {cart.map((line) => {
            const product = data.products.find((candidate) => candidate.id === line.productId);
            if (!product) return null;
            const noteIds = new Set(
              (data.productNoteGroups || [])
                .filter((group) => group.isActive && group.productIds.includes(product.id))
                .flatMap((group) => group.noteOptionIds),
            );
            const noteOptions = (data.productNoteOptions || [])
              .filter((item) => item.isActive && noteIds.has(item.id))
              .sort((a, b) => a.sortOrder - b.sortOrder);
            const selectedNotes = line.note.split("、").map((item) => item.trim()).filter(Boolean);
            return (
              <div className="cart-line" key={line.productId}>
                <div><strong>{product.nameZh}</strong><span>{formatMoney(itemSubtotal(product.price, line.quantity))}</span></div>
                <div className="stepper">
                  <button title="減少" onClick={() => setCart((current) => current.map((candidate) => candidate.productId === line.productId ? { ...candidate, quantity: Math.max(1, candidate.quantity - 1) } : candidate))}><Minus size={15} /></button>
                  <b>{line.quantity}</b>
                  <button title="增加" onClick={() => setCart((current) => current.map((candidate) => candidate.productId === line.productId ? { ...candidate, quantity: candidate.quantity + 1 } : candidate))}><Plus size={15} /></button>
                </div>
                {noteOptions.length > 0 && (
                  <div className="quick-notes">
                    {noteOptions.map((item) => (
                      <button
                        key={item.id}
                        className={selectedNotes.includes(item.label) ? "active" : ""}
                        onClick={() => toggleLineNote(line.productId, item.label)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <textarea placeholder="備註" value={note} onChange={(event) => setNote(event.target.value)} />
          <div className="cart-total"><span>合計</span><strong>{formatMoney(total)}</strong></div>
          {submitError && <p className="form-error">{submitError}</p>}
          <button className="primary-button wide" disabled={cart.length === 0} onClick={submit}>
            <Send size={18} />
            送出訂單
          </button>
        </aside>
      </section>
    </main>
  );
}
