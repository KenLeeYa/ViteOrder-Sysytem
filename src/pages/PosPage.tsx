import { Minus, Plus, Send, ShoppingBag, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { categoryName, noteLabel, orderTypeI18n, posLanguages, posText, productName, type PosLanguage } from "../lib/i18n";
import { formatMoney, itemSubtotal } from "../lib/money";
import { useStore } from "../lib/store";
import type { OrderType } from "../lib/types";

type CartLine = { productId: string; quantity: number; note: string };

const noteSeparator = "、";

export function PosPage() {
  const { data, createOrder } = useStore();
  const activeCategories = data.categories.filter((category) => category.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const [language, setLanguage] = useState<PosLanguage>("zh");
  const [categoryId, setCategoryId] = useState(activeCategories[0]?.id || "");
  const [orderType, setOrderType] = useState<OrderType>("TAKEOUT");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderNote, setOrderNote] = useState("");
  const [submitError, setSubmitError] = useState("");
  const navigate = useNavigate();
  const text = posText[language];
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
        const notes = line.note.split(noteSeparator).map((item) => item.trim()).filter(Boolean);
        const nextNotes = notes.includes(label) ? notes.filter((item) => item !== label) : [...notes, label];
        return { ...line, note: nextNotes.join(noteSeparator) };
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
      setSubmitError(text.submitError);
    }
  }

  return (
    <section className="pos-layout">
      <div>
        <PageHeader title={text.title} eyebrow="Staff Order Entry">
          <label className="compact-field">
            {text.language}
            <select value={language} onChange={(event) => setLanguage(event.target.value as PosLanguage)}>
              {posLanguages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
            </select>
          </label>
        </PageHeader>
        <div className="segmented">
          {(Object.keys(orderTypeI18n[language]) as OrderType[]).map((type) => (
            <button key={type} className={orderType === type ? "active" : ""} onClick={() => setOrderType(type)}>
              {orderTypeI18n[language][type]}
            </button>
          ))}
        </div>
        <div className="tabs">
          {activeCategories.map((category) => (
            <button key={category.id} className={categoryId === category.id ? "active" : ""} onClick={() => setCategoryId(category.id)}>
              {categoryName(category, language)}
            </button>
          ))}
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <button className="product-card" key={product.id} onClick={() => addProduct(product.id)}>
              {product.imageUrl && <img src={product.imageUrl} alt={productName(product, language)} />}
              <span>{productName(product, language)}</span>
              <strong>{formatMoney(product.price)}</strong>
            </button>
          ))}
        </div>
      </div>
      <aside className="cart-panel">
        <div className="cart-title">
          <h2>{text.cart}</h2>
          <span>{cart.length}</span>
        </div>
        <div className="cart-lines">
          {cart.length === 0 && <p className="muted">{text.empty}</p>}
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
            const selectedNotes = line.note.split(noteSeparator).map((item) => item.trim()).filter(Boolean);
            return (
              <div className="cart-line" key={line.productId}>
                <div>
                  <strong>{productName(product, language)}</strong>
                  <span>{formatMoney(product.price)} · {text.subtotal} {formatMoney(itemSubtotal(product.price, line.quantity))}</span>
                </div>
                <div className="stepper">
                  <button title={text.decrease} onClick={() => changeQuantity(line.productId, -1)}><Minus size={15} /></button>
                  <b>{line.quantity}</b>
                  <button title={text.increase} onClick={() => changeQuantity(line.productId, 1)}><Plus size={15} /></button>
                  <button title={text.remove} onClick={() => setCart((current) => current.filter((candidate) => candidate.productId !== line.productId))}><Trash2 size={15} /></button>
                </div>
                {noteOptions.length > 0 && (
                  <div className="quick-notes">
                    {noteOptions.map((note) => {
                      const label = noteLabel(note, language);
                      return (
                        <button
                          key={note.id}
                          className={selectedNotes.includes(label) ? "active" : ""}
                          onClick={() => toggleLineNote(line.productId, label)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
                <input placeholder={text.itemNote} value={line.note} onChange={(event) => setCart((current) => current.map((candidate) => (candidate.productId === line.productId ? { ...candidate, note: event.target.value } : candidate)))} />
              </div>
            );
          })}
        </div>
        <textarea placeholder={text.orderNote} value={orderNote} onChange={(event) => setOrderNote(event.target.value)} />
        <div className="cart-total">
          <span>{text.total}</span>
          <strong>{formatMoney(cartTotal)}</strong>
        </div>
        {submitError && <p className="form-error">{submitError}</p>}
        <button className="primary-button wide" disabled={cart.length === 0} onClick={submit}>
          <Send size={18} />
          {text.submit}
        </button>
        <a className="secondary-link" href="/menu" target="_blank" rel="noreferrer">
          <ShoppingBag size={16} />
          {text.openQr}
        </a>
      </aside>
    </section>
  );
}
