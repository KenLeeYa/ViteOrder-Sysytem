import { Minus, Plus, Send, ShoppingBag, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { categoryName, noteGroupName, noteLabel, orderTypeI18n, posLanguages, posText, productName, type PosLanguage } from "../lib/i18n";
import { formatMoney, itemSubtotal } from "../lib/money";
import { useStore } from "../lib/store";
import type { OrderType, ProductNoteGroup, ProductNoteOption } from "../lib/types";

type CartLine = { productId: string; quantity: number; note: string; noteOptionIds: string[] };

const noteSeparator = "、";

export function PosPage() {
  const { data, createOrder } = useStore();
  const activeCategories = data.categories.filter((category) => category.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const enabledOrderTypes: OrderType[] = data.store.enabledOrderTypes?.length ? data.store.enabledOrderTypes : ["DINE_IN", "TAKEOUT", "DELIVERY"];
  const [language, setLanguage] = useState<PosLanguage>("zh");
  const [categoryId, setCategoryId] = useState(activeCategories[0]?.id || "");
  const [orderType, setOrderType] = useState<OrderType>(enabledOrderTypes.includes("TAKEOUT") ? "TAKEOUT" : enabledOrderTypes[0]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderNote, setOrderNote] = useState("");
  const [submitError, setSubmitError] = useState("");
  const navigate = useNavigate();
  const text = posText[language];
  const products = data.products.filter((product) => product.isActive && product.categoryId === categoryId).sort((a, b) => a.sortOrder - b.sortOrder);

  function selectedNotes(noteOptionIds: string[]) {
    return noteOptionIds.map((id) => data.productNoteOptions.find((note) => note.id === id && note.isActive)).filter(Boolean) as ProductNoteOption[];
  }

  function noteAdjustment(noteOptionIds: string[]) {
    return selectedNotes(noteOptionIds).reduce((sum, note) => sum + (note.priceDelta || 0), 0);
  }

  function lineUnitPrice(basePrice: number, noteOptionIds: string[]) {
    return Math.max(0, basePrice + noteAdjustment(noteOptionIds));
  }

  function lineSubtotal(line: CartLine) {
    const product = data.products.find((candidate) => candidate.id === line.productId);
    return product ? itemSubtotal(lineUnitPrice(product.price, line.noteOptionIds), line.quantity) : 0;
  }

  const cartTotal = useMemo(() => cart.reduce((sum, line) => sum + lineSubtotal(line), 0), [cart, data.productNoteOptions, data.products]);

  function addProduct(productId: string) {
    setSubmitError("");
    setCart((current) => {
      const existing = current.find((line) => line.productId === productId);
      if (existing) return current.map((line) => (line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line));
      return [...current, { productId, quantity: 1, note: "", noteOptionIds: [] }];
    });
  }

  function changeQuantity(productId: string, delta: number) {
    setCart((current) => current.map((line) => (line.productId === productId ? { ...line, quantity: Math.max(1, line.quantity + delta) } : line)));
  }

  function productNoteGroups(productId: string) {
    return (data.productNoteGroups || [])
      .filter((group) => group.isActive && group.productIds.includes(productId))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  function buildLineNote(line: CartLine) {
    const labels = selectedNotes(line.noteOptionIds).map((note) => noteLabel(note, language));
    return [...labels, line.note.trim()].filter(Boolean).join(noteSeparator);
  }

  function hasMissingRequiredNotes() {
    return cart.some((line) => productNoteGroups(line.productId).some((group) => group.isRequired && !group.noteOptionIds.some((id) => line.noteOptionIds.includes(id))));
  }

  function toggleLineNote(productId: string, noteId: string, group: ProductNoteGroup) {
    setCart((current) =>
      current.map((line) => {
        if (line.productId !== productId) return line;
        const selected = new Set(line.noteOptionIds);
        if (group.selectionMode === "SINGLE") {
          group.noteOptionIds.forEach((id) => selected.delete(id));
          if (!line.noteOptionIds.includes(noteId) || group.isRequired) selected.add(noteId);
          return { ...line, noteOptionIds: [...selected] };
        }
        selected.has(noteId) ? selected.delete(noteId) : selected.add(noteId);
        return { ...line, noteOptionIds: [...selected] };
      }),
    );
  }

  function noteButtonLabel(note: ProductNoteOption) {
    const delta = note.priceDelta || 0;
    return `${noteLabel(note, language)}${delta ? ` ${delta > 0 ? "+" : ""}${formatMoney(delta)}` : ""}`;
  }

  function submit() {
    if (cart.length === 0) return;
    setSubmitError("");
    try {
      const order = createOrder({
        orderType,
        source: "STAFF",
        note: orderNote,
        items: cart.map((line) => ({ productId: line.productId, quantity: line.quantity, note: buildLineNote(line), noteOptionIds: line.noteOptionIds })),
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
          {enabledOrderTypes.map((type) => <button key={type} className={orderType === type ? "active" : ""} onClick={() => setOrderType(type)}>{orderTypeI18n[language][type]}</button>)}
        </div>
        <div className="tabs">
          {activeCategories.map((category) => <button key={category.id} className={categoryId === category.id ? "active" : ""} onClick={() => setCategoryId(category.id)}>{categoryName(category, language)}</button>)}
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
        <div className="cart-title"><h2>{text.cart}</h2><span>{cart.length}</span></div>
        <div className="cart-lines">
          {cart.length === 0 && <p className="muted">{text.empty}</p>}
          {cart.map((line) => {
            const product = data.products.find((candidate) => candidate.id === line.productId);
            if (!product) return null;
            const groups = productNoteGroups(product.id);
            const unitPrice = lineUnitPrice(product.price, line.noteOptionIds);
            return (
              <div className="cart-line" key={line.productId}>
                <div>
                  <strong>{productName(product, language)}</strong>
                  <span>{formatMoney(unitPrice)} · {text.subtotal} {formatMoney(itemSubtotal(unitPrice, line.quantity))}</span>
                </div>
                <div className="stepper">
                  <button title={text.decrease} onClick={() => changeQuantity(line.productId, -1)}><Minus size={15} /></button>
                  <b>{line.quantity}</b>
                  <button title={text.increase} onClick={() => changeQuantity(line.productId, 1)}><Plus size={15} /></button>
                  <button title={text.remove} onClick={() => setCart((current) => current.filter((candidate) => candidate.productId !== line.productId))}><Trash2 size={15} /></button>
                </div>
                {groups.map((group) => (
                  <div className="quick-notes" key={group.id}>
                    <span className="note-group-title">{noteGroupName(group, language)} {group.isRequired && "*"}</span>
                    {group.noteOptionIds.map((id) => data.productNoteOptions.find((note) => note.id === id && note.isActive)).filter(Boolean).map((note) => (
                      <button key={note!.id} className={line.noteOptionIds.includes(note!.id) ? "active" : ""} onClick={() => toggleLineNote(line.productId, note!.id, group)}>{noteButtonLabel(note!)}</button>
                    ))}
                  </div>
                ))}
                <input placeholder={text.itemNote} value={line.note} onChange={(event) => setCart((current) => current.map((candidate) => candidate.productId === line.productId ? { ...candidate, note: event.target.value } : candidate))} />
              </div>
            );
          })}
        </div>
        <textarea placeholder={text.orderNote} value={orderNote} onChange={(event) => setOrderNote(event.target.value)} />
        <div className="cart-total"><span>{text.total}</span><strong>{formatMoney(cartTotal)}</strong></div>
        {submitError && <p className="form-error">{submitError}</p>}
        {hasMissingRequiredNotes() && <p className="form-error">{text.missingRequiredNotes}</p>}
        <button className="primary-button wide" disabled={cart.length === 0 || hasMissingRequiredNotes()} onClick={submit}><Send size={18} />{text.submit}</button>
        <a className="secondary-link" href={`/menu/${data.store.id}`} target="_blank" rel="noreferrer"><ShoppingBag size={16} />{text.openQr}</a>
      </aside>
    </section>
  );
}
