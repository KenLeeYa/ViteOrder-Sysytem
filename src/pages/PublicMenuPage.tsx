import { Minus, Plus, Send, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  categoryName,
  customerLanguages,
  noteGroupName,
  noteLabel,
  orderTypeI18n,
  productName,
  publicText,
  type CustomerLanguage,
} from "../lib/i18n";
import { formatMoney, itemSubtotal } from "../lib/money";
import { useStore } from "../lib/store";
import type { IntegrationPlatform, OrderType, PaymentOption, ProductNoteGroup, ProductNoteOption } from "../lib/types";

type CartLine = { productId: string; quantity: number; note: string; noteOptionIds: string[] };

const noteSeparator = "、";

export function PublicMenuPage() {
  const { data, createOrder, recordOnlinePayment, requestCustomerPayment } = useStore();
  const categories = data.categories.filter((category) => category.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const enabledOrderTypes: OrderType[] = data.store.enabledOrderTypes?.length ? data.store.enabledOrderTypes : ["DINE_IN", "TAKEOUT", "DELIVERY"];
  const [language, setLanguage] = useState<CustomerLanguage>("zh");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<OrderType>(enabledOrderTypes[0]);
  const [tableNo, setTableNo] = useState("A1");
  const [note, setNote] = useState("");
  const [submittedNo, setSubmittedNo] = useState("");
  const [submittedOrderId, setSubmittedOrderId] = useState("");
  const [readyNotified, setReadyNotified] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const text = publicText[language];
  const products = data.products.filter((product) => product.isActive && product.categoryId === categoryId).sort((a, b) => a.sortOrder - b.sortOrder);
  const total = useMemo(
    () => cart.reduce((sum, line) => {
      const product = data.products.find((candidate) => candidate.id === line.productId);
      return sum + (product ? itemSubtotal(lineUnitPrice(product.price, line.noteOptionIds), line.quantity) : 0);
    }, 0),
    [cart, data.productNoteOptions, data.products],
  );
  const qrPaymentMethods = (data.store.paymentMethods || []).filter((method) => method.isActive && method.availableInQr);
  const submittedOrder = data.orders.find((order) => order.id === submittedOrderId);
  const isReady = submittedOrder?.status === "READY";
  const pickupParts = submittedNo.split("-");
  const pickupNo = pickupParts[pickupParts.length - 1] || submittedNo.slice(-4);

  useEffect(() => {
    if (!isReady || readyNotified) return;
    setReadyNotified(true);
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    new Notification(text.ready, { body: text.readyHint });
  }, [isReady, readyNotified, text.ready, text.readyHint]);

  function add(productId: string) {
    setSubmittedNo("");
    setSubmitError("");
    setCart((current) => {
      const existing = current.find((line) => line.productId === productId);
      if (existing) return current.map((line) => (line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line));
      return [...current, { productId, quantity: 1, note: "", noteOptionIds: [] }];
    });
  }

  function selectedNotes(noteOptionIds: string[]) {
    return noteOptionIds.map((id) => data.productNoteOptions.find((note) => note.id === id && note.isActive)).filter(Boolean) as ProductNoteOption[];
  }

  function noteAdjustment(noteOptionIds: string[]) {
    return selectedNotes(noteOptionIds).reduce((sum, item) => sum + (item.priceDelta || 0), 0);
  }

  function lineUnitPrice(basePrice: number, noteOptionIds: string[]) {
    return Math.max(0, basePrice + noteAdjustment(noteOptionIds));
  }

  function mobilePaymentLabel(platform: IntegrationPlatform) {
    if (platform === "LINE_PAY") return "LINE Pay";
    if (platform === "JKO_PAY") return "街口支付";
    return platform;
  }

  function mobilePaymentPlatform(method: PaymentOption) {
    return method.linkedPlatforms?.find((platform) => platform === "LINE_PAY" || platform === "JKO_PAY");
  }

  function paymentMethodLabel(method: PaymentOption) {
    return method.label;
  }

  function choosePayment(method: PaymentOption) {
    if (method.id === "CASH") {
      requestCustomerPayment(submittedOrderId, method.id);
      window.alert("已選擇現金付款，請至櫃台由店員確認後結帳。");
      return;
    }
    const platform = mobilePaymentPlatform(method);
    if (!platform) return;
    const integration = data.integrations.find((item) => item.platform === platform);
    if (!submittedOrderId) {
      window.alert("請先送出訂單，再選擇行動支付付款。");
      return;
    }
    if (!integration?.enabled || !integration.clientId || !integration.clientSecret || (platform === "JKO_PAY" && !integration.storeId)) {
      recordOnlinePayment(submittedOrderId, method.id, `QR-DEMO-${platform}-${Date.now()}`);
      window.alert(`${mobilePaymentLabel(platform)} 測試付款完成，已依訂單金額回寫 POS 結帳。正式上線需填入金流憑證並改由後端確認付款。`);
      return;
    }
    recordOnlinePayment(submittedOrderId, method.id, `QR-${platform}-${Date.now()}`);
    window.alert(`${mobilePaymentLabel(platform)} 付款完成，已依訂單金額回寫 POS 結帳。`);
  }

  function submit() {
    if (cart.length === 0) return;
    setSubmitError("");
    try {
      const order = createOrder({
        orderType,
        source: "QR_MENU",
        tableNo: orderType === "DINE_IN" ? tableNo : undefined,
        note,
        items: cart.map((line) => ({ ...line, note: buildLineNote(line), noteOptionIds: line.noteOptionIds })),
      });
      setSubmittedNo(order.orderNo);
      setSubmittedOrderId(order.id);
      setReadyNotified(false);
      if (orderType === "TAKEOUT") {
        const orderNoParts = order.orderNo.split("-");
        window.alert(`取餐號碼：${orderNoParts[orderNoParts.length - 1] || order.orderNo}`);
      }
      if ("Notification" in window && Notification.permission === "default") {
        void Notification.requestPermission();
      }
      setCart([]);
      setNote("");
    } catch {
      setSubmitError(text.submitError);
    }
  }

  const languageFlags: Record<CustomerLanguage, string> = {
    zh: "🇹🇼",
    en: "🇺🇸",
    vi: "🇻🇳",
    ja: "🇯🇵",
    ko: "🇰🇷",
    th: "🇹🇭",
    ms: "🇲🇾",
  };

  function productNoteGroups(productId: string) {
    return (data.productNoteGroups || [])
      .filter((group) => group.isActive && group.productIds.includes(productId))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  function buildLineNote(line: CartLine) {
    const labels = line.noteOptionIds
      .map((id) => data.productNoteOptions.find((note) => note.id === id))
      .filter(Boolean)
      .map((note) => noteLabel(note!, language));
    return [...labels, line.note.trim()].filter(Boolean).join(noteSeparator);
  }

  function hasMissingRequiredNotes() {
    return cart.some((line) =>
      productNoteGroups(line.productId).some((group) => group.isRequired && !group.noteOptionIds.some((id) => line.noteOptionIds.includes(id))),
    );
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

  return (
    <main className="public-menu">
      <header className="menu-hero">
        <img src="https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=1200&q=80" alt="Vietnamese food" />
        <div>
          <span className="eyebrow">QR Menu</span>
          <h1>{data.store.name}</h1>
        </div>
      </header>
      {submittedNo && <div className="success-banner">{text.success}: {submittedNo}{orderType === "TAKEOUT" ? ` · 取餐號碼 ${pickupNo}` : ""}. {text.successHint}</div>}
      {isReady && <div className="success-banner ready-banner">{text.ready}: {submittedNo}. {text.readyHint}</div>}
      <section className="public-body">
        <div>
          <div className="flag-language-switch" aria-label={text.language}>
            {customerLanguages.map((item) => (
              <button key={item.code} type="button" className={language === item.code ? "active" : ""} title={item.label} aria-label={item.label} onClick={() => setLanguage(item.code)}>
                <span>{languageFlags[item.code]}</span>
              </button>
            ))}
          </div>
          <div className="segmented">
            {enabledOrderTypes.map((type) => (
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
              <article className="menu-item clickable compact-menu-item" key={product.id} onClick={() => add(product.id)}>
                {product.imageUrl && <img src={product.imageUrl} alt={productName(product, language)} />}
                <div>
                  <strong>{productName(product, language)}</strong>
                  {product.description && <span>{product.description}</span>}
                  <em>{formatMoney(product.price)}</em>
                </div>
              </article>
            ))}
          </div>
        </div>
        <aside className="cart-panel public-cart">
          <div className="cart-title">
            <h2>{text.cart}</h2>
            <ShoppingBag size={20} />
          </div>
          {orderType === "DINE_IN" && <label>{text.tableNo}<input value={tableNo} onChange={(event) => setTableNo(event.target.value)} /></label>}
          {cart.map((line) => {
            const product = data.products.find((candidate) => candidate.id === line.productId);
            if (!product) return null;
            const groups = productNoteGroups(product.id);
            const unitPrice = lineUnitPrice(product.price, line.noteOptionIds);
            return (
              <div className="cart-line" key={line.productId}>
                <div><strong>{productName(product, language)}</strong><span>{formatMoney(itemSubtotal(unitPrice, line.quantity))}</span></div>
                <div className="stepper">
                  <button title={text.decrease} onClick={() => setCart((current) => current.map((candidate) => candidate.productId === line.productId ? { ...candidate, quantity: Math.max(1, candidate.quantity - 1) } : candidate))}><Minus size={15} /></button>
                  <b>{line.quantity}</b>
                  <button title={text.increase} onClick={() => setCart((current) => current.map((candidate) => candidate.productId === line.productId ? { ...candidate, quantity: candidate.quantity + 1 } : candidate))}><Plus size={15} /></button>
                </div>
                {groups.map((group) => (
                  <div className="quick-notes" key={group.id}>
                    <span className="note-group-title">{noteGroupName(group, language)} {group.isRequired && "*"}</span>
                    {group.noteOptionIds
                      .map((id) => data.productNoteOptions.find((item) => item.id === id && item.isActive))
                      .filter(Boolean)
                      .map((item) => (
                        <button
                          key={item!.id}
                          className={line.noteOptionIds.includes(item!.id) ? "active" : ""}
                          onClick={() => toggleLineNote(line.productId, item!.id, group)}
                        >
                          {noteLabel(item!, language)}{item!.priceDelta ? ` ${item!.priceDelta > 0 ? "+" : ""}${formatMoney(item!.priceDelta)}` : ""}
                        </button>
                      ))}
                  </div>
                ))}
              </div>
            );
          })}
          <textarea placeholder={text.note} value={note} onChange={(event) => setNote(event.target.value)} />
          <div className="cart-total"><span>{text.total}</span><strong>{formatMoney(total)}</strong></div>
          {submitError && <p className="form-error">{submitError}</p>}
          {hasMissingRequiredNotes() && <p className="form-error">{text.missingRequiredNotes}</p>}
          <button className="primary-button wide" disabled={cart.length === 0 || hasMissingRequiredNotes()} onClick={submit}>
            <Send size={18} />
            {text.submit}
          </button>
          {submittedOrder && (
            <div className="note-box">
              <strong>#{submittedOrder.orderNo}</strong>
              <p>{orderTypeI18n[language][submittedOrder.orderType]} · {submittedOrder.items.map((item) => `${item.productNameZhSnapshot} x${item.quantity}`).join("、")}</p>
              <p>應付金額：{formatMoney(submittedOrder.finalAmount)}</p>
              {submittedOrder.note && <p>{submittedOrder.note}</p>}
              {!submittedOrder.paidAt && !submittedOrder.requestedPaymentMethod && qrPaymentMethods.length > 0 && (
                <div className="payment-choice-panel">
                  <strong>請選擇付款方式</strong>
                  {qrPaymentMethods.map((method) => (
                    <button className={method.id === "CASH" ? "secondary-button" : "primary-button"} type="button" key={method.id} onClick={() => choosePayment(method)}>
                      {paymentMethodLabel(method)}
                    </button>
                  ))}
                </div>
              )}
              {!submittedOrder.paidAt && submittedOrder.requestedPaymentMethod === "CASH" && <p className="cash-hint">已選擇現金付款，請由店員確認結帳。</p>}
              {submittedOrder.paidAt && <p className="paid-hint">付款完成，請保留此畫面。</p>}
            </div>
          )}
        </aside>
      </section>
    </main>
  );
}
