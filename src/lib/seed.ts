import type { AppData, Category, Product, ProductNoteGroup, ProductNoteOption, User } from "./types";

const STORE_ID = "store-vietorder-demo";
export const DEFAULT_PASSWORD = "ChangeMe123!";
export const DEFAULT_PASSWORD_HASH =
  "9a4aabf0e5cf71cae2cea646613ce7e2a5919fa758e56819704be25a3a2c1f0b";

const users: User[] = [
  { id: "user-owner", storeId: STORE_ID, name: "總部 店主", email: "hq-owner@vietorder.local", passwordHash: DEFAULT_PASSWORD_HASH, role: "OWNER", isActive: true },
  { id: "user-manager", storeId: STORE_ID, name: "總部 店長", email: "hq-manager@vietorder.local", passwordHash: DEFAULT_PASSWORD_HASH, role: "MANAGER", isActive: true },
  { id: "user-staff", storeId: STORE_ID, name: "總部 員工", email: "hq-staff@vietorder.local", passwordHash: DEFAULT_PASSWORD_HASH, role: "STAFF", isActive: true },
  { id: "user-kitchen", storeId: STORE_ID, name: "總部 廚房", email: "hq-kitchen@vietorder.local", passwordHash: DEFAULT_PASSWORD_HASH, role: "KITCHEN", isActive: true },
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

const productImages: Record<string, string> = {
  "prod-beef-pho": "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=700&q=80",
  "prod-crispy-chicken-pho": "https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=700&q=80",
  "prod-grilled-meat-pho": "https://images.unsplash.com/photo-1569058242567-93de6f36f8eb?auto=format&fit=crop&w=700&q=80",
  "prod-fried-fish-pho": "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=700&q=80",
  "prod-beef-rice-noodles": "https://images.unsplash.com/photo-1503764654157-72d979d9af2f?auto=format&fit=crop&w=700&q=80",
  "prod-crispy-chicken-rice-noodles": "https://images.unsplash.com/photo-1562967916-eb82221dfb36?auto=format&fit=crop&w=700&q=80",
  "prod-grilled-meat-rice-noodles": "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=700&q=80",
  "prod-fried-fish-rice-noodles": "https://images.unsplash.com/photo-1534766555764-ce878a5e3a2b?auto=format&fit=crop&w=700&q=80",
  "prod-shrimp-spring-rolls": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=700&q=80",
  "prod-shrimp-pancake": "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=700&q=80",
  "prod-crispy-fried-chicken": "https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=700&q=80",
  "prod-crispy-chicken-wings": "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=700&q=80",
  "prod-shrimp-chips": "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=700&q=80",
  "prod-fried-pumpkin": "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=700&q=80",
  "prod-french-fries": "https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=700&q=80",
  "prod-fried-fish-cup": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=700&q=80",
  "prod-beef-baguette": "https://images.unsplash.com/photo-1600628421066-f6bda6a7b976?auto=format&fit=crop&w=700&q=80",
  "prod-grilled-meat-baguette": "https://images.unsplash.com/photo-1619096252214-ef06c45683e3?auto=format&fit=crop&w=700&q=80",
  "prod-fried-fish-baguette": "https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=700&q=80",
  "prod-condensed-milk-baguette": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80",
  "prod-vietnamese-latte": "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=700&q=80",
  "prod-coconut-americano": "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=700&q=80",
  "prod-coconut-water": "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=700&q=80",
};

const productsWithImages = products.map((product) => ({
  ...product,
  imageUrl: product.imageUrl || productImages[product.id],
}));

const seedProductNoteOptions: ProductNoteOption[] = [
  { id: "note-original", storeId: STORE_ID, label: "原味", labelEn: "Original", priceDelta: 0, sortOrder: 1, isActive: true },
  { id: "note-sour-spicy", storeId: STORE_ID, label: "酸辣湯底", labelEn: "Sour & Spicy Soup Base", priceDelta: 0, sortOrder: 2, isActive: true },
  { id: "note-special-laksa", storeId: STORE_ID, label: "叻沙湯底", labelEn: "Laksa Soup Base", priceDelta: 0, sortOrder: 3, isActive: true },
  { id: "note-no-nine-layer-basil", storeId: STORE_ID, label: "不加九層塔", labelEn: "No Thai Basil", priceDelta: 0, sortOrder: 10, isActive: true },
  { id: "note-no-onion", storeId: STORE_ID, label: "不加洋蔥", labelEn: "No Onion", priceDelta: 0, sortOrder: 11, isActive: true },
  { id: "note-no-rau-ram", storeId: STORE_ID, label: "不加大陸妹", labelEn: "No Lettuce", priceDelta: 0, sortOrder: 12, isActive: true },
  { id: "note-no-bean-sprout", storeId: STORE_ID, label: "不加豆芽菜", labelEn: "No Bean Sprouts", priceDelta: 0, sortOrder: 13, isActive: true },
  { id: "note-no-cucumber", storeId: STORE_ID, label: "不加小黃瓜", labelEn: "No Cucumber", priceDelta: 0, sortOrder: 14, isActive: true },
  { id: "note-no-pickled-carrot", storeId: STORE_ID, label: "不加白紅蘿蔔絲", labelEn: "No Pickled Carrot", priceDelta: 0, sortOrder: 15, isActive: true },
  { id: "note-no-peanut", storeId: STORE_ID, label: "不加花生", labelEn: "No Peanut", priceDelta: 0, sortOrder: 16, isActive: true },
  { id: "note-mild-plus", storeId: STORE_ID, label: "微辣", labelEn: "Very Mild", priceDelta: 0, sortOrder: 20, isActive: true },
  { id: "note-small-spicy", storeId: STORE_ID, label: "小辣", labelEn: "Mild Spicy", priceDelta: 0, sortOrder: 21, isActive: true },
  { id: "note-medium-spicy", storeId: STORE_ID, label: "中辣", labelEn: "Medium Spicy", priceDelta: 0, sortOrder: 22, isActive: true },
  { id: "note-large-spicy", storeId: STORE_ID, label: "大辣", labelEn: "Hot Spicy", priceDelta: 0, sortOrder: 23, isActive: true },
  { id: "note-extra-spicy", storeId: STORE_ID, label: "特辣", labelEn: "Extra Spicy", priceDelta: 0, sortOrder: 24, isActive: true },
  { id: "note-add-lemon-juice", storeId: STORE_ID, label: "加購檸檬汁", labelEn: "Add Lemon Juice", priceDelta: 5, sortOrder: 30, isActive: true },
  { id: "note-add-noodles", storeId: STORE_ID, label: "加麵", labelEn: "Add Noodles", priceDelta: 30, sortOrder: 31, isActive: true },
  { id: "note-double-meat", storeId: STORE_ID, label: "肉量加倍", labelEn: "Double Meat", priceDelta: 60, sortOrder: 32, isActive: true },
  { id: "note-add-cilantro", storeId: STORE_ID, label: "加多香菜", labelEn: "Extra Cilantro", priceDelta: 0, sortOrder: 40, isActive: false },
  { id: "note-no-cilantro", storeId: STORE_ID, label: "不加香菜", labelEn: "No Cilantro", priceDelta: 0, sortOrder: 41, isActive: true },
  { id: "note-no-mayo", storeId: STORE_ID, label: "不加美乃滋", labelEn: "No Mayonnaise", priceDelta: 0, sortOrder: 42, isActive: true },
  { id: "note-cut", storeId: STORE_ID, label: "切塊", labelEn: "Cut", priceDelta: 0, sortOrder: 50, isActive: true },
  { id: "note-no-cut", storeId: STORE_ID, label: "不切塊", labelEn: "Do Not Cut", priceDelta: 0, sortOrder: 51, isActive: true },
  { id: "note-no-raw-chili", storeId: STORE_ID, label: "不加生辣椒", labelEn: "No Fresh Chili", priceDelta: 0, sortOrder: 60, isActive: true },
];

const seedProductNoteGroups: ProductNoteGroup[] = [
  {
    id: "group-pho-flavor",
    storeId: STORE_ID,
    name: "河粉湯頭",
    productIds: ["prod-beef-pho", "prod-crispy-chicken-pho", "prod-grilled-meat-pho", "prod-fried-fish-pho"],
    noteOptionIds: ["note-original", "note-sour-spicy", "note-special-laksa"],
    selectionMode: "SINGLE",
    isRequired: true,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "group-pho-no-toppings",
    storeId: STORE_ID,
    name: "河粉不加品項",
    productIds: ["prod-beef-pho", "prod-crispy-chicken-pho", "prod-grilled-meat-pho", "prod-fried-fish-pho"],
    noteOptionIds: ["note-no-nine-layer-basil", "note-no-onion", "note-no-rau-ram", "note-no-bean-sprout"],
    selectionMode: "MULTIPLE",
    isRequired: false,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "group-rice-noodle-no-toppings",
    storeId: STORE_ID,
    name: "米線不加品項",
    productIds: ["prod-beef-rice-noodles", "prod-crispy-chicken-rice-noodles", "prod-grilled-meat-rice-noodles", "prod-fried-fish-rice-noodles"],
    noteOptionIds: ["note-no-cucumber", "note-no-pickled-carrot", "note-no-onion", "note-no-bean-sprout", "note-no-peanut"],
    selectionMode: "MULTIPLE",
    isRequired: false,
    sortOrder: 3,
    isActive: true,
  },
  {
    id: "group-spicy-level",
    storeId: STORE_ID,
    name: "辣度",
    productIds: ["prod-beef-pho", "prod-crispy-chicken-pho", "prod-grilled-meat-pho", "prod-fried-fish-pho", "prod-beef-rice-noodles", "prod-crispy-chicken-rice-noodles", "prod-grilled-meat-rice-noodles", "prod-fried-fish-rice-noodles", "prod-beef-baguette", "prod-grilled-meat-baguette", "prod-fried-fish-baguette"],
    noteOptionIds: ["note-mild-plus", "note-small-spicy", "note-medium-spicy", "note-large-spicy", "note-extra-spicy"],
    selectionMode: "SINGLE",
    isRequired: false,
    sortOrder: 4,
    isActive: true,
  },
  {
    id: "group-add-ons",
    storeId: STORE_ID,
    name: "加購品項",
    productIds: ["prod-beef-pho", "prod-crispy-chicken-pho", "prod-grilled-meat-pho", "prod-fried-fish-pho", "prod-beef-rice-noodles", "prod-crispy-chicken-rice-noodles", "prod-grilled-meat-rice-noodles", "prod-fried-fish-rice-noodles"],
    noteOptionIds: ["note-add-lemon-juice", "note-add-noodles", "note-double-meat"],
    selectionMode: "MULTIPLE",
    isRequired: false,
    sortOrder: 5,
    isActive: true,
  },
  {
    id: "group-baguette",
    storeId: STORE_ID,
    name: "法國麵包",
    productIds: ["prod-beef-baguette", "prod-grilled-meat-baguette", "prod-fried-fish-baguette", "prod-condensed-milk-baguette"],
    noteOptionIds: ["note-small-spicy", "note-large-spicy", "note-add-cilantro", "note-no-cilantro", "note-no-cucumber", "note-no-mayo", "note-no-onion", "note-no-pickled-carrot"],
    selectionMode: "MULTIPLE",
    isRequired: false,
    sortOrder: 6,
    isActive: true,
  },
  {
    id: "group-condensed-milk-baguette",
    storeId: STORE_ID,
    name: "煉乳麵包",
    productIds: ["prod-condensed-milk-baguette"],
    noteOptionIds: ["note-cut", "note-no-cut"],
    selectionMode: "SINGLE",
    isRequired: false,
    sortOrder: 7,
    isActive: true,
  },
  {
    id: "group-green-papaya",
    storeId: STORE_ID,
    name: "青木瓜",
    productIds: ["prod-shrimp-spring-rolls"],
    noteOptionIds: ["note-no-raw-chili", "note-no-peanut", "note-no-nine-layer-basil"],
    selectionMode: "MULTIPLE",
    isRequired: false,
    sortOrder: 8,
    isActive: true,
  },
];

export function createSeedData(): AppData {
  return {
    catalogVersion: 7,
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
      {
        id: "store-vietorder-branch-1",
        organizationId: "org-vietorder-demo",
        name: "VietOrder 分店一",
        code: "BR01",
        isActive: true,
      },
    ],
    integrations: [
      { platform: "MC_PRINT3", enabled: false, menuSyncEnabled: false, orderSyncEnabled: false, printConnectionMode: "CLOUDPRNT" },
      { platform: "FOODPANDA", enabled: false, menuSyncEnabled: false, orderSyncEnabled: false },
      { platform: "UBEREATS", enabled: false, menuSyncEnabled: false, orderSyncEnabled: false },
      { platform: "LINE_PAY", enabled: false, menuSyncEnabled: false, orderSyncEnabled: false },
      { platform: "JKO_PAY", enabled: false, menuSyncEnabled: false, orderSyncEnabled: false },
    ],
    store: {
      id: STORE_ID,
      name: "VietOrder 越式小館",
      timezone: "Asia/Taipei",
      currency: "TWD",
      cancelPin: "0000",
      enabledOrderTypes: ["DINE_IN", "TAKEOUT", "DELIVERY"],
      paymentMethods: [
        { id: "CASH", label: "現金", isActive: true, availableInPos: true, availableInQr: true },
        { id: "LINE_PAY", label: "LINE Pay", isActive: true, linkedPlatforms: ["LINE_PAY"], availableInPos: true, availableInQr: true },
        { id: "JKO_PAY", label: "街口支付", isActive: true, linkedPlatforms: ["JKO_PAY"], availableInPos: true, availableInQr: true },
        { id: "FOODPANDA", label: "熊貓", isActive: true, linkedPlatforms: ["FOODPANDA"], availableInPos: false, availableInQr: false },
        { id: "UBEREATS", label: "UB", isActive: true, linkedPlatforms: ["UBEREATS"], availableInPos: false, availableInQr: false },
      ],
    },
    users,
    categories,
    products: productsWithImages,
    productNoteOptions: seedProductNoteOptions,
    productNoteGroups: seedProductNoteGroups,
    orders: [],
    payments: [],
    printJobs: [],
    auditLogs: [],
  };
}
