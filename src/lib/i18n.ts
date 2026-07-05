import type { Category, OrderType, Product, ProductNoteGroup, ProductNoteOption } from "./types";

export type CustomerLanguage = "zh" | "en" | "vi" | "ja" | "ko" | "th" | "ms";
export type PosLanguage = "zh" | "vi";
export type Language = CustomerLanguage | PosLanguage;

export const customerLanguages: Array<{ code: CustomerLanguage; label: string }> = [
  { code: "zh", label: "中文" },
  { code: "en", label: "English" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "th", label: "ไทย" },
  { code: "ms", label: "Bahasa Melayu" },
];

export const posLanguages: Array<{ code: PosLanguage; label: string }> = [
  { code: "zh", label: "中文" },
  { code: "vi", label: "Tiếng Việt" },
];

const pick = (language: Language, values: Record<Language | "zh", string | undefined>) => values[language] || values.zh || "";

export function categoryName(category: Category, language: Language) {
  return pick(language, {
    zh: category.nameZh,
    en: category.nameEn,
    vi: category.nameVi,
    ja: category.nameJa,
    ko: category.nameKo,
    th: category.nameTh,
    ms: category.nameMs,
  });
}

export function productName(product: Product, language: Language) {
  return pick(language, {
    zh: product.nameZh,
    en: product.nameEn,
    vi: product.nameVi,
    ja: product.nameJa,
    ko: product.nameKo,
    th: product.nameTh,
    ms: product.nameMs,
  });
}

export function noteLabel(note: ProductNoteOption, language: Language) {
  return pick(language, {
    zh: note.label,
    en: note.labelEn,
    vi: note.labelVi,
    ja: note.labelJa,
    ko: note.labelKo,
    th: note.labelTh,
    ms: note.labelMs,
  });
}

export function noteGroupName(group: ProductNoteGroup, language: Language) {
  return pick(language, {
    zh: group.name,
    en: group.nameEn,
    vi: group.nameVi,
    ja: group.nameJa,
    ko: group.nameKo,
    th: group.nameTh,
    ms: group.nameMs,
  });
}

export const orderTypeI18n: Record<Language, Record<OrderType, string>> = {
  zh: { DINE_IN: "內用", TAKEOUT: "外帶", DELIVERY: "外送" },
  en: { DINE_IN: "Dine in", TAKEOUT: "Takeout", DELIVERY: "Delivery" },
  vi: { DINE_IN: "Ăn tại chỗ", TAKEOUT: "Mang đi", DELIVERY: "Giao hàng" },
  ja: { DINE_IN: "店内", TAKEOUT: "持ち帰り", DELIVERY: "配達" },
  ko: { DINE_IN: "매장 식사", TAKEOUT: "포장", DELIVERY: "배달" },
  th: { DINE_IN: "ทานที่ร้าน", TAKEOUT: "กลับบ้าน", DELIVERY: "จัดส่ง" },
  ms: { DINE_IN: "Makan di kedai", TAKEOUT: "Bawa pulang", DELIVERY: "Penghantaran" },
};

export const publicText: Record<CustomerLanguage, Record<string, string>> = {
  zh: {
    language: "語言",
    success: "訂單已送出",
    successHint: "請稍候，店員會為您確認。",
    ready: "餐點已可取餐",
    readyHint: "請至櫃台取餐。",
    tableNo: "桌號",
    customerName: "姓名",
    cart: "購物車",
    subtotal: "小計",
    total: "總計",
    note: "備註",
    submit: "送出訂單",
    add: "加入",
    decrease: "減少",
    increase: "增加",
    submitError: "送出訂單失敗，請重新整理後再試一次。",
    missingRequiredNotes: "請先選擇必填註記。",
  },
  en: {
    language: "Language",
    success: "Order sent",
    successHint: "Please wait while we confirm your order.",
    ready: "Your order is ready",
    readyHint: "Please pick it up at the counter.",
    tableNo: "Table",
    customerName: "Name",
    cart: "Cart",
    subtotal: "Subtotal",
    total: "Total",
    note: "Note",
    submit: "Send order",
    add: "Add",
    decrease: "Decrease",
    increase: "Increase",
    submitError: "Could not send the order. Please refresh and try again.",
    missingRequiredNotes: "Please choose the required options first.",
  },
  vi: {
    language: "Ngôn ngữ",
    success: "Đã gửi đơn",
    successHint: "Vui lòng chờ nhân viên xác nhận.",
    ready: "Món đã sẵn sàng",
    readyHint: "Vui lòng đến quầy nhận món.",
    tableNo: "Số bàn",
    customerName: "Tên",
    cart: "Giỏ hàng",
    subtotal: "Tạm tính",
    total: "Tổng cộng",
    note: "Ghi chú",
    submit: "Gửi đơn",
    add: "Thêm",
    decrease: "Giảm",
    increase: "Tăng",
    submitError: "Không thể gửi đơn. Vui lòng tải lại và thử lại.",
    missingRequiredNotes: "Vui lòng chọn các tùy chọn bắt buộc.",
  },
  ja: {
    language: "言語",
    success: "注文を送信しました",
    successHint: "確認まで少々お待ちください。",
    ready: "料理の受け取り準備ができました",
    readyHint: "カウンターまでお越しください。",
    tableNo: "テーブル番号",
    customerName: "お名前",
    cart: "カート",
    subtotal: "小計",
    total: "合計",
    note: "備考",
    submit: "注文する",
    add: "追加",
    decrease: "減らす",
    increase: "増やす",
    submitError: "注文を送信できませんでした。再読み込みしてもう一度お試しください。",
    missingRequiredNotes: "必須オプションを選択してください。",
  },
  ko: {
    language: "언어",
    success: "주문이 전송되었습니다",
    successHint: "직원이 확인할 때까지 잠시 기다려 주세요.",
    ready: "주문하신 음식이 준비되었습니다",
    readyHint: "카운터에서 받아 주세요.",
    tableNo: "테이블",
    customerName: "이름",
    cart: "장바구니",
    subtotal: "소계",
    total: "합계",
    note: "메모",
    submit: "주문 보내기",
    add: "추가",
    decrease: "감소",
    increase: "증가",
    submitError: "주문을 보낼 수 없습니다. 새로고침 후 다시 시도해 주세요.",
    missingRequiredNotes: "필수 옵션을 먼저 선택해 주세요.",
  },
  th: {
    language: "ภาษา",
    success: "ส่งออเดอร์แล้ว",
    successHint: "กรุณารอสักครู่ พนักงานจะตรวจสอบให้",
    ready: "อาหารพร้อมรับแล้ว",
    readyHint: "กรุณารับอาหารที่เคาน์เตอร์",
    tableNo: "โต๊ะ",
    customerName: "ชื่อ",
    cart: "ตะกร้า",
    subtotal: "ยอดย่อย",
    total: "รวม",
    note: "หมายเหตุ",
    submit: "ส่งออเดอร์",
    add: "เพิ่ม",
    decrease: "ลด",
    increase: "เพิ่ม",
    submitError: "ส่งออเดอร์ไม่สำเร็จ กรุณารีเฟรชแล้วลองอีกครั้ง",
    missingRequiredNotes: "กรุณาเลือกตัวเลือกที่จำเป็นก่อน",
  },
  ms: {
    language: "Bahasa",
    success: "Pesanan dihantar",
    successHint: "Sila tunggu sementara staf mengesahkan pesanan anda.",
    ready: "Pesanan anda sudah siap",
    readyHint: "Sila ambil di kaunter.",
    tableNo: "Meja",
    customerName: "Nama",
    cart: "Troli",
    subtotal: "Subtotal",
    total: "Jumlah",
    note: "Nota",
    submit: "Hantar pesanan",
    add: "Tambah",
    decrease: "Kurangkan",
    increase: "Tambah",
    submitError: "Pesanan gagal dihantar. Sila muat semula dan cuba lagi.",
    missingRequiredNotes: "Sila pilih pilihan wajib dahulu.",
  },
};

export const posText: Record<PosLanguage, Record<string, string>> = {
  zh: {
    title: "POS 點餐",
    language: "語言",
    cart: "購物車",
    empty: "點選商品加入訂單",
    subtotal: "小計",
    itemNote: "品項備註",
    orderNote: "訂單備註",
    total: "總計",
    submit: "送出訂單",
    openQr: "開啟顧客 QR 菜單",
    decrease: "減少",
    increase: "增加",
    remove: "移除",
    submitError: "送出訂單失敗，請重新整理後再試一次。",
    missingRequiredNotes: "請先選擇必填註記。",
  },
  vi: {
    title: "POS gọi món",
    language: "Ngôn ngữ",
    cart: "Giỏ hàng",
    empty: "Chọn món để thêm vào đơn",
    subtotal: "Tạm tính",
    itemNote: "Ghi chú món",
    orderNote: "Ghi chú đơn",
    total: "Tổng cộng",
    submit: "Gửi đơn",
    openQr: "Mở menu QR khách hàng",
    decrease: "Giảm",
    increase: "Tăng",
    remove: "Xóa",
    submitError: "Không thể gửi đơn. Vui lòng tải lại và thử lại.",
    missingRequiredNotes: "Vui lòng chọn các tùy chọn bắt buộc.",
  },
};
