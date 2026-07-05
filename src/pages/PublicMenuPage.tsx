import { Minus, Plus, Send, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import {
  categoryName,
  customerLanguages,
  noteLabel,
  orderTypeI18n,
  productName,
  publicText,
  type CustomerLanguage,
} from "../lib/i18n";
import { formatMoney, itemSubtotal } from "../lib/money";
import { useStore } from "../lib/store";
import type { OrderType } from "../lib/types";

type CartLine = { productId: string; quantity: number; note: string };

const noteSeparator = "、";

export function PublicMenuPage() {
  const { data, createOrder } = useStore();
  const categories = data.categories.filter((category) => category.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const [language, setLanguage] = useState<CustomerLanguage>("zh");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [tableNo, setTableNo] = useState("A1");
  const [customerName, setCustomerName] = useState("");
  const [note, setNote] = useState("");
  const [submittedNo, setSubmittedNo] = useState("");
  const [submitError, setSubmitError] = useState("");
  const text = publicText[language];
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
      setSubmitError(text.submitError);
    }
  }

  function toggleLineNote(productId: string, label: string) {
    setCart((current) =>
      current.map((line) => {
        if (line.productId !== productId) return line;
        const notes = line.note.split(noteSeparator).map((item) => item.trim()).filter(Boolean);
        const nextNotes = notes.includes(label) ? notes.filter((item) => item !== label) : [...notes, label];
        return { ...line, note: nextNotes.join(noteSeparator) };
      }),
    );
  }

  return (
    <main className="public-menu">
      <header className="menu-hero">
        <img src="https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=1200&q=80" alt="Vietnamese food" />
        <div>
          <span className="eyebrow">QR Menu</span>
          <h1>{data.store.name}</h1>
        </div>
      </header>
      {submittedNo && <div className="success-banner">{text.success}: {submittedNo}. {text.successHint}</div>}
      <section className="public-body">
        <div>
          <label className="compact-field">
            {text.language}
            <select value={language} onChange={(event) => setLanguage(event.target.value as CustomerLanguage)}>
              {customerLanguages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
            </select>
          </label>
          <div className="segmented">
            {(Object.keys(orderTypeI18n[language]) as OrderType[]).map((type) => (
              <button key={type} className={orderType === type ? "active" : ""} onClick={() => setOrderType(type)}>
                {orderTypeI18n[language][type]}
              </button>
            ))}
          </div>
          <div className="tabs">
            {categories.map((category) => (
              <button key={category.id} className={categoryId === category.id ? "active" : ""} onClick={() => setCategoryId(category.id)}>
                {categoryName(category, language)}
              </button>
            ))}
          </div>
          <div className="menu-list">
            {products.map((product) => (
              <article className="menu-item" key={product.id}>
                {product.imageUrl && <img src={product.imageUrl} alt={productName(product, language)} />}
                <div>
                  <strong>{productName(product, language)}</strong>
                  {product.description && <span>{product.description}</span>}
                  <em>{formatMoney(product.price)}</em>
                </div>
                <button className="icon-button filled" title={text.add} onClick={() => add(product.id)}>
                  <Plus size={18} />
                </button>
              </article>
            ))}
          </div>
        </div>
        <aside className="cart-panel public-cart">
          <div className="cart-title">
            <h2>{text.cart}</h2>
            <ShoppingBag size={20} />
          </div>
          <label>{text.tableNo}<input value={tableNo} onChange={(event) => setTableNo(event.target.value)} /></label>
          <label>{text.customerName}<input value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></label>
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
            const selectedNotes = line.note.split(noteSeparator).map((item) => item.trim()).filter(Boolean);
            return (
              <div className="cart-line" key={line.productId}>
                <div><strong>{productName(product, language)}</strong><span>{formatMoney(itemSubtotal(product.price, line.quantity))}</span></div>
                <div className="stepper">
                  <button title={text.decrease} onClick={() => setCart((current) => current.map((candidate) => candidate.productId === line.productId ? { ...candidate, quantity: Math.max(1, candidate.quantity - 1) } : candidate))}><Minus size={15} /></button>
                  <b>{line.quantity}</b>
                  <button title={text.increase} onClick={() => setCart((current) => current.map((candidate) => candidate.productId === line.productId ? { ...candidate, quantity: candidate.quantity + 1 } : candidate))}><Plus size={15} /></button>
                </div>
                {noteOptions.length > 0 && (
                  <div className="quick-notes">
                    {noteOptions.map((item) => {
                      const label = noteLabel(item, language);
                      return (
                        <button
                          key={item.id}
                          className={selectedNotes.includes(label) ? "active" : ""}
                          onClick={() => toggleLineNote(line.productId, label)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          <textarea placeholder={text.note} value={note} onChange={(event) => setNote(event.target.value)} />
          <div className="cart-total"><span>{text.total}</span><strong>{formatMoney(total)}</strong></div>
          {submitError && <p className="form-error">{submitError}</p>}
          <button className="primary-button wide" disabled={cart.length === 0} onClick={submit}>
            <Send size={18} />
            {text.submit}
          </button>
        </aside>
      </section>
    </main>
  );
}
