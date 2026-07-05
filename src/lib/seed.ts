import type { AppData, Category, Product, ProductNoteGroup, ProductNoteOption, User } from "./types";

const STORE_ID = "store-vietorder-demo";
export const DEFAULT_PASSWORD = "ChangeMe123!";
export const DEFAULT_PASSWORD_HASH =
  "9a4aabf0e5cf71cae2cea646613ce7e2a5919fa758e56819704be25a3a2c1f0b";

const users: User[] = [
  { id: "user-owner", storeId: STORE_ID, name: "Owner", email: "owner@vietorder.local", passwordHash: DEFAULT_PASSWORD_HASH, role: "OWNER", isActive: true },
  { id: "user-manager", storeId: STORE_ID, name: "Manager", email: "manager@vietorder.local", passwordHash: DEFAULT_PASSWORD_HASH, role: "MANAGER", isActive: true },
  { id: "user-staff", storeId: STORE_ID, name: "Staff", email: "staff@vietorder.local", passwordHash: DEFAULT_PASSWORD_HASH, role: "STAFF", isActive: true },
  { id: "user-kitchen", storeId: STORE_ID, name: "Kitchen", email: "kitchen@vietorder.local", passwordHash: DEFAULT_PASSWORD_HASH, role: "KITCHEN", isActive: true },
];

const categories: Category[] = [
  { id: "cat-pho", storeId: STORE_ID, nameZh: "湯河粉", nameVi: "Pho", nameEn: "Pho", nameJa: "フォー", nameKo: "쌀국수", nameTh: "เฝอ", nameMs: "Pho", sortOrder: 1, isActive: true },
  { id: "cat-rice-noodles", storeId: STORE_ID, nameZh: "涼拌米線", nameVi: "Bun lanh", nameEn: "Rice Noodles", nameJa: "冷やし米麺", nameKo: "비빔 쌀국수", nameTh: "เส้นหมี่เย็น", nameMs: "Mi beras sejuk", sortOrder: 2, isActive: true },
  { id: "cat-classic-snacks", storeId: STORE_ID, nameZh: "經典小吃", nameVi: "Mon an vat", nameEn: "Classic Snacks", nameJa: "定番スナック", nameKo: "클래식 스낵", nameTh: "ของว่างยอดนิยม", nameMs: "Snek klasik", sortOrder: 3, isActive: true },
  { id: "cat-fried-sides", storeId: STORE_ID, nameZh: "炸物與配菜", nameVi: "Do chien", nameEn: "Fried & Sides", nameJa: "揚げ物・サイド", nameKo: "튀김과 사이드", nameTh: "ของทอดและเครื่องเคียง", nameMs: "Gorengan dan sampingan", sortOrder: 4, isActive: true },
  { id: "cat-baguette", storeId: STORE_ID, nameZh: "法國麵包", nameVi: "Banh mi", nameEn: "Baguette", nameJa: "バゲット", nameKo: "바게트", nameTh: "บาแก็ต", nameMs: "Baguette", sortOrder: 5, isActive: true },
  { id: "cat-drinks", storeId: STORE_ID, nameZh: "飲料", nameVi: "Do uong", nameEn: "Drinks", nameJa: "ドリンク", nameKo: "음료", nameTh: "เครื่องดื่ม", nameMs: "Minuman", sortOrder: 6, isActive: true },
];

const products: Product[] = [
  { id: "prod-beef-pho", storeId: STORE_ID, categoryId: "cat-pho", nameZh: "牛肉湯河粉", nameVi: "Phở thịt bò", nameEn: "Beef Pho", nameJa: "牛肉フォー", nameKo: "소고기 쌀국수", nameTh: "เฝอเนื้อ", nameMs: "Pho daging lembu", price: 150, sortOrder: 1, isActive: true },
  { id: "prod-crispy-chicken-pho", storeId: STORE_ID, categoryId: "cat-pho", nameZh: "香酥雞湯河粉", nameVi: "Phở gà giòn", nameEn: "Crispy Chicken Pho", nameJa: "クリスピーチキンフォー", nameKo: "바삭한 치킨 쌀국수", nameTh: "เฝอไก่กรอบ", nameMs: "Pho ayam rangup", price: 150, sortOrder: 2, isActive: true },
  { id: "prod-grilled-meat-pho", storeId: STORE_ID, categoryId: "cat-pho", nameZh: "烤肉湯河粉", nameVi: "Phở thịt nướng", nameEn: "Grilled Meat Pho", nameJa: "焼き肉フォー", nameKo: "구운 고기 쌀국수", nameTh: "เฝอหมูย่าง", nameMs: "Pho daging panggang", price: 130, sortOrder: 3, isActive: true },
  { id: "prod-fried-fish-pho", storeId: STORE_ID, categoryId: "cat-pho", nameZh: "炸魚湯河粉", nameVi: "Phở cá chiên", nameEn: "Fried Fish Pho", nameJa: "揚げ魚フォー", nameKo: "생선튀김 쌀국수", nameTh: "เฝอปลาทอด", nameMs: "Pho ikan goreng", price: 170, sortOrder: 4, isActive: true },
  { id: "prod-beef-rice-noodles", storeId: STORE_ID, categoryId: "cat-rice-noodles", nameZh: "牛肉涼拌米線", nameVi: "Bún lạnh thịt bò", nameEn: "Beef Rice Noodles", nameJa: "牛肉冷やし米麺", nameKo: "소고기 비빔 쌀국수", nameTh: "เส้นหมี่เย็นเนื้อ", nameMs: "Mi beras sejuk daging lembu", price: 140, sortOrder: 1, isActive: true },
  { id: "prod-crispy-chicken-rice-noodles", storeId: STORE_ID, categoryId: "cat-rice-noodles", nameZh: "香酥雞涼拌米線", nameVi: "Bún lạnh gà giòn", nameEn: "Crispy Chicken Rice Noodles", nameJa: "クリスピーチキン冷やし米麺", nameKo: "바삭한 치킨 비빔 쌀국수", nameTh: "เส้นหมี่เย็นไก่กรอบ", nameMs: "Mi beras sejuk ayam rangup", price: 140, sortOrder: 2, isActive: true },
  { id: "prod-grilled-meat-rice-noodles", storeId: STORE_ID, categoryId: "cat-rice-noodles", nameZh: "烤肉涼拌米線", nameVi: "Bún lạnh thịt nướng", nameEn: "Grilled Meat Rice Noodles", nameJa: "焼き肉冷やし米麺", nameKo: "구운 고기 비빔 쌀국수", nameTh: "เส้นหมี่เย็นหมูย่าง", nameMs: "Mi beras sejuk daging panggang", price: 120, sortOrder: 3, isActive: true },
  { id: "prod-fried-fish-rice-noodles", storeId: STORE_ID, categoryId: "cat-rice-noodles", nameZh: "炸魚涼拌米線", nameVi: "Bún lạnh cá chiên", nameEn: "Fried Fish Rice Noodles", nameJa: "揚げ魚冷やし米麺", nameKo: "생선튀김 비빔 쌀국수", nameTh: "เส้นหมี่เย็นปลาทอด", nameMs: "Mi beras sejuk ikan goreng", price: 140, sortOrder: 4, isActive: true },
  { id: "prod-shrimp-spring-rolls", storeId: STORE_ID, categoryId: "cat-classic-snacks", nameZh: "鮮蝦涼皮春捲", nameVi: "Gỏi cuốn", nameEn: "Fresh Shrimp Spring Rolls", nameJa: "海老の生春巻き", nameKo: "새우 월남쌈", nameTh: "ปอเปี๊ยะสดกุ้ง", nameMs: "Popia segar udang", price: 90, sortOrder: 1, isActive: true },
  { id: "prod-shrimp-pancake", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "皇家大蝦餅", nameVi: "Bánh tôm hoàng gia", nameEn: "Shrimp Pancake", nameJa: "海老のお好み揚げ", nameKo: "새우전", nameTh: "แพนเค้กกุ้ง", nameMs: "Lempeng udang", price: 170, sortOrder: 1, isActive: true },
  { id: "prod-crispy-fried-chicken", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "越式香酥雞", nameVi: "Gà giòn", nameEn: "Vietnamese Crispy Fried Chicken", nameJa: "ベトナム風クリスピーチキン", nameKo: "베트남식 바삭한 치킨", nameTh: "ไก่ทอดกรอบเวียดนาม", nameMs: "Ayam goreng rangup Vietnam", price: 90, sortOrder: 2, isActive: true },
  { id: "prod-crispy-chicken-wings", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "越式香酥炸雞翅", nameVi: "Cánh gà chiên", nameEn: "Vietnamese Crispy Chicken Wings", nameJa: "ベトナム風クリスピー手羽先", nameKo: "베트남식 바삭한 닭날개", nameTh: "ปีกไก่ทอดกรอบเวียดนาม", nameMs: "Kepak ayam goreng rangup Vietnam", price: 90, sortOrder: 3, isActive: true },
  { id: "prod-shrimp-chips", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "越式炸蝦片", nameVi: "Tôm chiên giòn", nameEn: "Vietnamese Shrimp Chips", nameJa: "ベトナム風えびせん", nameKo: "베트남식 새우칩", nameTh: "ข้าวเกรียบกุ้งเวียดนาม", nameMs: "Keropok udang Vietnam", price: 60, sortOrder: 4, isActive: true },
  { id: "prod-fried-pumpkin", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "渣男瓜瓜", nameVi: "Bí đỏ chiên giòn", nameEn: "Fried Pumpkin", nameJa: "かぼちゃフライ", nameKo: "단호박 튀김", nameTh: "ฟักทองทอด", nameMs: "Labu goreng", price: 90, sortOrder: 5, isActive: true },
  { id: "prod-french-fries", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "炸片薯薯", nameVi: "Khoai tây chiên", nameEn: "French Fries", nameJa: "フライドポテト", nameKo: "감자튀김", nameTh: "เฟรนช์ฟรายส์", nameMs: "Kentang goreng", price: 90, sortOrder: 6, isActive: true },
  { id: "prod-fried-fish-cup", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "炸魚杯杯", nameVi: "Cá chiên giòn", nameEn: "Fried Fish Cup", nameJa: "揚げ魚カップ", nameKo: "생선튀김 컵", nameTh: "ถ้วยปลาทอด", nameMs: "Cawan ikan goreng", price: 100, sortOrder: 7, isActive: true },
  { id: "prod-beef-baguette", storeId: STORE_ID, categoryId: "cat-baguette", nameZh: "牛肉法國麵包", nameVi: "Bánh mỳ thịt bò", nameEn: "Beef Baguette", nameJa: "牛肉バゲット", nameKo: "소고기 바게트", nameTh: "บาแก็ตเนื้อ", nameMs: "Baguette daging lembu", price: 120, sortOrder: 1, isActive: true },
  { id: "prod-grilled-meat-baguette", storeId: STORE_ID, categoryId: "cat-baguette", nameZh: "烤肉法國麵包", nameVi: "Bánh mỳ thịt nướng", nameEn: "Grilled Meat Baguette", nameJa: "焼き肉バゲット", nameKo: "구운 고기 바게트", nameTh: "บาแก็ตหมูย่าง", nameMs: "Baguette daging panggang", price: 110, sortOrder: 2, isActive: true },
  { id: "prod-fried-fish-baguette", storeId: STORE_ID, categoryId: "cat-baguette", nameZh: "炸魚法國麵包", nameVi: "Bánh mì cá chiên", nameEn: "Fried Fish Baguette", nameJa: "揚げ魚バゲット", nameKo: "생선튀김 바게트", nameTh: "บาแก็ตปลาทอด", nameMs: "Baguette ikan goreng", price: 120, sortOrder: 3, isActive: true },
  { id: "prod-condensed-milk-baguette", storeId: STORE_ID, categoryId: "cat-baguette", nameZh: "煉乳法國麵包", nameVi: "Bánh mỳ sữa", nameEn: "Sweet Condensed Milk Baguette", nameJa: "練乳バゲット", nameKo: "연유 바게트", nameTh: "บาแก็ตนมข้นหวาน", nameMs: "Baguette susu pekat manis", price: 70, sortOrder: 4, isActive: true },
  { id: "prod-vietnamese-latte", storeId: STORE_ID, categoryId: "cat-drinks", nameZh: "越式拿鐵", nameVi: "Cà phê sữa", nameEn: "Vietnamese Latte", nameJa: "ベトナムラテ", nameKo: "베트남 라떼", nameTh: "ลาเต้เวียดนาม", nameMs: "Latte Vietnam", price: 60, sortOrder: 1, isActive: true },
  { id: "prod-coconut-americano", storeId: STORE_ID, categoryId: "cat-drinks", nameZh: "生椰美式", nameVi: "Cà phê dừa", nameEn: "Coconut Americano", nameJa: "ココナッツアメリカーノ", nameKo: "코코넛 아메리카노", nameTh: "อเมริกาโน่มะพร้าว", nameMs: "Americano kelapa", price: 80, sortOrder: 2, isActive: true },
  { id: "prod-coconut-water", storeId: STORE_ID, categoryId: "cat-drinks", nameZh: "沁涼椰子水", nameVi: "Nước dừa", nameEn: "Coconut Water", nameJa: "ココナッツウォーター", nameKo: "코코넛 워터", nameTh: "น้ำมะพร้าว", nameMs: "Air kelapa", price: 80, sortOrder: 3, isActive: true },
];

const productNoteOptions: ProductNoteOption[] = [
  { id: "note-original", storeId: STORE_ID, label: "原味", labelEn: "Original", labelVi: "Nguyên vị", labelJa: "オリジナル", labelKo: "기본", labelTh: "รสดั้งเดิม", labelMs: "Asli", sortOrder: 1, isActive: true },
  { id: "note-sour-spicy", storeId: STORE_ID, label: "酸辣", labelEn: "Sour & Spicy", labelVi: "Chua cay", labelJa: "酸辣", labelKo: "새콤매콤", labelTh: "เปรี้ยวเผ็ด", labelMs: "Masam pedas", sortOrder: 2, isActive: true },
  { id: "note-special-laksa", storeId: STORE_ID, label: "特製叻沙", labelEn: "Special Laksa", labelVi: "Laksa đặc biệt", labelJa: "特製ラクサ", labelKo: "스페셜 락사", labelTh: "ลักซาพิเศษ", labelMs: "Laksa istimewa", sortOrder: 3, isActive: true },
];

const productNoteGroups: ProductNoteGroup[] = [
  {
    id: "group-pho-flavor",
    storeId: STORE_ID,
    name: "湯河粉口味",
    productIds: ["prod-beef-pho", "prod-crispy-chicken-pho", "prod-grilled-meat-pho", "prod-fried-fish-pho"],
    noteOptionIds: ["note-original", "note-sour-spicy", "note-special-laksa"],
    selectionMode: "SINGLE",
    isRequired: true,
    sortOrder: 1,
    isActive: true,
  },
];

export function createSeedData(): AppData {
  return {
    catalogVersion: 2,
    organization: {
      id: "org-vietorder-demo",
      name: "VietOrder 總部",
    },
    branches: [
      {
        id: STORE_ID,
        organizationId: "org-vietorder-demo",
        name: "VietOrder 越式小館",
        code: "MAIN",
        isActive: true,
      },
    ],
    integrations: [
      { platform: "MC_PRINT3", enabled: false, menuSyncEnabled: false, orderSyncEnabled: false },
      { platform: "FOODPANDA", enabled: false, menuSyncEnabled: false, orderSyncEnabled: false },
      { platform: "UBEREATS", enabled: false, menuSyncEnabled: false, orderSyncEnabled: false },
    ],
    store: {
      id: STORE_ID,
      name: "VietOrder 越式小館",
      timezone: "Asia/Taipei",
      currency: "TWD",
      cancelPin: "0000",
      enabledOrderTypes: ["DINE_IN", "TAKEOUT", "DELIVERY"],
      paymentMethods: [
        { id: "CASH", label: "現金", isActive: true },
        { id: "LINE_PAY", label: "LINE Pay", isActive: true },
        { id: "JKO_PAY", label: "街口支付", isActive: true },
        { id: "FOODPANDA", label: "熊貓", isActive: true },
        { id: "UBEREATS", label: "UB", isActive: true },
      ],
    },
    users,
    categories,
    products,
    productNoteOptions,
    productNoteGroups,
    orders: [],
    payments: [],
    printJobs: [],
    auditLogs: [],
  };
}
