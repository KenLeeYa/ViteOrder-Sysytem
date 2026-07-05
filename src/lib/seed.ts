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
  { id: "cat-pho", storeId: STORE_ID, nameZh: "湯河粉", nameVi: "Pho", nameEn: "Pho", sortOrder: 1, isActive: true },
  { id: "cat-rice-noodles", storeId: STORE_ID, nameZh: "涼拌米線", nameVi: "Bun lanh", nameEn: "Rice Noodles", sortOrder: 2, isActive: true },
  { id: "cat-classic-snacks", storeId: STORE_ID, nameZh: "經典小吃", nameVi: "Mon an vat", nameEn: "Classic Snacks", sortOrder: 3, isActive: true },
  { id: "cat-fried-sides", storeId: STORE_ID, nameZh: "炸物與配菜", nameVi: "Do chien", nameEn: "Fried & Sides", sortOrder: 4, isActive: true },
  { id: "cat-baguette", storeId: STORE_ID, nameZh: "法國麵包", nameVi: "Banh mi", nameEn: "Baguette", sortOrder: 5, isActive: true },
  { id: "cat-drinks", storeId: STORE_ID, nameZh: "飲料", nameVi: "Do uong", nameEn: "Drinks", sortOrder: 6, isActive: true },
];

const products: Product[] = [
  { id: "prod-beef-pho", storeId: STORE_ID, categoryId: "cat-pho", nameZh: "牛肉湯河粉", nameVi: "Phở thịt bò", nameEn: "Beef Pho", price: 150, sortOrder: 1, isActive: true },
  { id: "prod-crispy-chicken-pho", storeId: STORE_ID, categoryId: "cat-pho", nameZh: "香酥雞湯河粉", nameVi: "Phở gà giòn", nameEn: "Crispy Chicken Pho", price: 150, sortOrder: 2, isActive: true },
  { id: "prod-grilled-meat-pho", storeId: STORE_ID, categoryId: "cat-pho", nameZh: "烤肉湯河粉", nameVi: "Phở thịt nướng", nameEn: "Grilled Meat Pho", price: 130, sortOrder: 3, isActive: true },
  { id: "prod-fried-fish-pho", storeId: STORE_ID, categoryId: "cat-pho", nameZh: "炸魚湯河粉", nameVi: "Phở cá chiên", nameEn: "Fried Fish Pho", price: 170, sortOrder: 4, isActive: true },
  { id: "prod-beef-rice-noodles", storeId: STORE_ID, categoryId: "cat-rice-noodles", nameZh: "牛肉涼拌米線", nameVi: "Bún lạnh thịt bò", nameEn: "Beef Rice Noodles", price: 140, sortOrder: 1, isActive: true },
  { id: "prod-crispy-chicken-rice-noodles", storeId: STORE_ID, categoryId: "cat-rice-noodles", nameZh: "香酥雞涼拌米線", nameVi: "Bún lạnh gà giòn", nameEn: "Crispy Chicken Rice Noodles", price: 140, sortOrder: 2, isActive: true },
  { id: "prod-grilled-meat-rice-noodles", storeId: STORE_ID, categoryId: "cat-rice-noodles", nameZh: "烤肉涼拌米線", nameVi: "Bún lạnh thịt nướng", nameEn: "Grilled Meat Rice Noodles", price: 120, sortOrder: 3, isActive: true },
  { id: "prod-fried-fish-rice-noodles", storeId: STORE_ID, categoryId: "cat-rice-noodles", nameZh: "炸魚涼拌米線", nameVi: "Bún lạnh cá chiên", nameEn: "Fried Fish Rice Noodles", price: 140, sortOrder: 4, isActive: true },
  { id: "prod-shrimp-spring-rolls", storeId: STORE_ID, categoryId: "cat-classic-snacks", nameZh: "鮮蝦涼皮春捲", nameVi: "Gỏi cuốn", nameEn: "Fresh Shrimp Spring Rolls", price: 90, sortOrder: 1, isActive: true },
  { id: "prod-shrimp-pancake", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "皇家大蝦餅", nameVi: "Bánh tôm hoàng gia", nameEn: "Shrimp Pancake", price: 170, sortOrder: 1, isActive: true },
  { id: "prod-crispy-fried-chicken", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "越式香酥雞", nameVi: "Gà giòn", nameEn: "Vietnamese Crispy Fried Chicken", price: 90, sortOrder: 2, isActive: true },
  { id: "prod-crispy-chicken-wings", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "越式香酥炸雞翅", nameVi: "Cánh gà chiên", nameEn: "Vietnamese Crispy Chicken Wings", price: 90, sortOrder: 3, isActive: true },
  { id: "prod-shrimp-chips", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "越式炸蝦片", nameVi: "Tôm chiên giòn", nameEn: "Vietnamese Shrimp Chips", price: 60, sortOrder: 4, isActive: true },
  { id: "prod-fried-pumpkin", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "渣男瓜瓜", nameVi: "Bí đỏ chiên giòn", nameEn: "Fried Pumpkin", price: 90, sortOrder: 5, isActive: true },
  { id: "prod-french-fries", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "炸片薯薯", nameVi: "Khoai tây chiên", nameEn: "French Fries", price: 90, sortOrder: 6, isActive: true },
  { id: "prod-fried-fish-cup", storeId: STORE_ID, categoryId: "cat-fried-sides", nameZh: "炸魚杯杯", nameVi: "Cá chiên giòn", nameEn: "Fried Fish Cup", price: 100, sortOrder: 7, isActive: true },
  { id: "prod-beef-baguette", storeId: STORE_ID, categoryId: "cat-baguette", nameZh: "牛肉法國麵包", nameVi: "Bánh mỳ thịt bò", nameEn: "Beef Baguette", price: 120, sortOrder: 1, isActive: true },
  { id: "prod-grilled-meat-baguette", storeId: STORE_ID, categoryId: "cat-baguette", nameZh: "烤肉法國麵包", nameVi: "Bánh mỳ thịt nướng", nameEn: "Grilled Meat Baguette", price: 110, sortOrder: 2, isActive: true },
  { id: "prod-fried-fish-baguette", storeId: STORE_ID, categoryId: "cat-baguette", nameZh: "炸魚法國麵包", nameVi: "Bánh mì cá chiên", nameEn: "Fried Fish Baguette", price: 120, sortOrder: 3, isActive: true },
  { id: "prod-condensed-milk-baguette", storeId: STORE_ID, categoryId: "cat-baguette", nameZh: "煉乳法國麵包", nameVi: "Bánh mỳ sữa", nameEn: "Sweet Condensed Milk Baguette", price: 70, sortOrder: 4, isActive: true },
  { id: "prod-vietnamese-latte", storeId: STORE_ID, categoryId: "cat-drinks", nameZh: "越式拿鐵", nameVi: "Cà phê sữa", nameEn: "Vietnamese Latte", price: 60, sortOrder: 1, isActive: true },
  { id: "prod-coconut-americano", storeId: STORE_ID, categoryId: "cat-drinks", nameZh: "生椰美式", nameVi: "Cà phê dừa", nameEn: "Coconut Americano", price: 80, sortOrder: 2, isActive: true },
  { id: "prod-coconut-water", storeId: STORE_ID, categoryId: "cat-drinks", nameZh: "沁涼椰子水", nameVi: "Nước dừa", nameEn: "Coconut Water", price: 80, sortOrder: 3, isActive: true },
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
    sortOrder: 1,
    isActive: true,
  },
];

export function createSeedData(): AppData {
  return {
    catalogVersion: 2,
    store: {
      id: STORE_ID,
      name: "VietOrder 越式小館",
      timezone: "Asia/Taipei",
      currency: "TWD",
    },
    users,
    categories,
    products,
    productNoteOptions,
    productNoteGroups,
    orders: [],
    payments: [],
    auditLogs: [],
  };
}
