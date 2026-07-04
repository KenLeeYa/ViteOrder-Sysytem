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
  { id: "cat-pho", storeId: STORE_ID, nameZh: "河粉", nameVi: "Pho", nameEn: "Pho", sortOrder: 1, isActive: true },
  { id: "cat-rice", storeId: STORE_ID, nameZh: "飯類", nameVi: "Com", nameEn: "Rice", sortOrder: 2, isActive: true },
  { id: "cat-snack", storeId: STORE_ID, nameZh: "小吃", nameVi: "Mon an nhe", nameEn: "Snacks", sortOrder: 3, isActive: true },
  { id: "cat-drink", storeId: STORE_ID, nameZh: "飲品", nameVi: "Do uong", nameEn: "Drinks", sortOrder: 4, isActive: true },
];

const image = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&q=80`;

const products: Product[] = [
  {
    id: "prod-beef-pho",
    storeId: STORE_ID,
    categoryId: "cat-pho",
    nameZh: "牛肉河粉",
    nameVi: "Pho bo",
    nameEn: "Beef Pho",
    mnemonicCode: "NBH",
    description: "清甜牛骨湯頭、嫩牛肉片與九層塔。",
    price: 150,
    imageUrl: image("photo-1582878826629-29b7ad1cdc43"),
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "prod-chicken-pho",
    storeId: STORE_ID,
    categoryId: "cat-pho",
    nameZh: "雞肉河粉",
    nameVi: "Pho ga",
    nameEn: "Chicken Pho",
    mnemonicCode: "JRH",
    description: "雞湯河粉，附檸檬與豆芽。",
    price: 140,
    imageUrl: image("photo-1569562211093-4ed0d0758f12"),
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "prod-pork-rice",
    storeId: STORE_ID,
    categoryId: "cat-rice",
    nameZh: "烤豬排飯",
    nameVi: "Com suon",
    nameEn: "Grilled Pork Rice",
    mnemonicCode: "ZPF",
    description: "炭香豬排、酸甜蘿蔔與魚露醬汁。",
    price: 145,
    imageUrl: image("photo-1604908176997-125f25cc6f3d"),
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "prod-spring-roll",
    storeId: STORE_ID,
    categoryId: "cat-snack",
    nameZh: "鮮蝦生春捲",
    nameVi: "Goi cuon",
    nameEn: "Fresh Spring Rolls",
    mnemonicCode: "SCJ",
    description: "米紙包鮮蝦、米線、生菜，附花生醬。",
    price: 120,
    imageUrl: image("photo-1559847844-5315695dadae"),
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "prod-banh-mi",
    storeId: STORE_ID,
    categoryId: "cat-snack",
    nameZh: "越式法國麵包",
    nameVi: "Banh mi",
    nameEn: "Banh Mi",
    mnemonicCode: "FMB",
    description: "酥脆麵包夾肉醬、醃菜與香菜。",
    price: 110,
    imageUrl: image("photo-1606755962773-d324e9a13086"),
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "prod-coffee",
    storeId: STORE_ID,
    categoryId: "cat-drink",
    nameZh: "越南冰咖啡",
    nameVi: "Ca phe sua da",
    nameEn: "Vietnamese Iced Coffee",
    mnemonicCode: "BKS",
    description: "煉乳與深焙咖啡，甜度固定。",
    price: 75,
    imageUrl: image("photo-1461023058943-07fcbe16d735"),
    sortOrder: 1,
    isActive: true,
  },
];

const productNoteOptions: ProductNoteOption[] = [
  { id: "note-spicy", storeId: STORE_ID, label: "加辣", sortOrder: 1, isActive: true },
  { id: "note-no-sprout", storeId: STORE_ID, label: "不要豆芽", sortOrder: 2, isActive: true },
  { id: "note-no-lettuce", storeId: STORE_ID, label: "不要生菜", sortOrder: 3, isActive: true },
  { id: "note-no-cilantro", storeId: STORE_ID, label: "不要香菜", sortOrder: 4, isActive: true },
];

const productNoteGroups: ProductNoteGroup[] = [
  {
    id: "group-pho-notes",
    storeId: STORE_ID,
    name: "河粉客製",
    productIds: ["prod-beef-pho", "prod-chicken-pho"],
    noteOptionIds: ["note-spicy", "note-no-sprout", "note-no-cilantro"],
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "group-snack-notes",
    storeId: STORE_ID,
    name: "小吃客製",
    productIds: ["prod-spring-roll", "prod-banh-mi"],
    noteOptionIds: ["note-spicy", "note-no-lettuce", "note-no-cilantro"],
    sortOrder: 2,
    isActive: true,
  },
];

export function createSeedData(): AppData {
  return {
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
