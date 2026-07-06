import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.organization.upsert({
    where: { id: "org_demo_vietorder" },
    update: {},
    create: {
      id: "org_demo_vietorder",
      name: "VietOrder Demo Organization",
      status: "ACTIVE",
    },
  });

  await prisma.branch.createMany({
    data: [
      {
        id: "branch_demo_hq",
        organizationId: "org_demo_vietorder",
        code: "HQ",
        name: "Headquarters Demo",
        timezone: "Asia/Taipei",
        currency: "TWD",
      },
      {
        id: "branch_demo_01",
        organizationId: "org_demo_vietorder",
        code: "BR01",
        name: "Branch 01 Demo",
        timezone: "Asia/Taipei",
        currency: "TWD",
      },
    ],
    skipDuplicates: true,
  });

  await prisma.productCategory.createMany({
    data: [
      {
        id: "cat_demo_pho",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        nameZh: "湯河粉",
        nameEn: "Pho",
        nameVi: "Phở",
        nameJa: "フォー",
        nameKo: "쌀국수",
        nameTh: "เฝอ",
        nameMs: "Pho",
        sortOrder: 10,
      },
      {
        id: "cat_demo_drinks",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        nameZh: "飲料",
        nameEn: "Drinks",
        nameVi: "Đồ uống",
        nameJa: "ドリンク",
        nameKo: "음료",
        nameTh: "เครื่องดื่ม",
        nameMs: "Minuman",
        sortOrder: 20,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.product.createMany({
    data: [
      {
        id: "prod_demo_beef_pho",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        categoryId: "cat_demo_pho",
        nameZh: "牛肉湯河粉",
        nameEn: "Beef Pho",
        nameVi: "Phở bò",
        nameJa: "牛肉フォー",
        nameKo: "소고기 쌀국수",
        nameTh: "เฝอเนื้อ",
        nameMs: "Pho daging lembu",
        price: "150.00",
        sortOrder: 10,
      },
      {
        id: "prod_demo_iced_tea",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        categoryId: "cat_demo_drinks",
        nameZh: "冰茶",
        nameEn: "Iced Tea",
        nameVi: "Trà đá",
        nameJa: "アイスティー",
        nameKo: "아이스티",
        nameTh: "ชาเย็น",
        nameMs: "Teh ais",
        price: "35.00",
        sortOrder: 10,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.modifierGroup.createMany({
    data: [
      {
        id: "modgrp_demo_spice",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        nameZh: "辣度",
        nameEn: "Spice Level",
        nameVi: "Mức cay",
        nameJa: "辛さ",
        nameKo: "매운맛 단계",
        nameTh: "ระดับความเผ็ด",
        nameMs: "Tahap pedas",
        selectionMode: "SINGLE",
        isRequired: false,
        minSelect: 0,
        maxSelect: 1,
        sortOrder: 10,
      },
      {
        id: "modgrp_demo_addons",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        nameZh: "加購品項",
        nameEn: "Add-ons",
        nameVi: "Món thêm",
        nameJa: "追加トッピング",
        nameKo: "추가 메뉴",
        nameTh: "รายการเพิ่มเติม",
        nameMs: "Tambahan",
        selectionMode: "MULTIPLE",
        isRequired: false,
        minSelect: 0,
        sortOrder: 20,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.modifierItem.createMany({
    data: [
      {
        id: "moditem_demo_mild",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        modifierGroupId: "modgrp_demo_spice",
        nameZh: "小辣",
        nameEn: "Mild",
        nameVi: "Ít cay",
        nameJa: "少し辛い",
        nameKo: "약간 매운맛",
        nameTh: "เผ็ดน้อย",
        nameMs: "Kurang pedas",
        priceDelta: "0.00",
        sortOrder: 10,
      },
      {
        id: "moditem_demo_extra_noodles",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        modifierGroupId: "modgrp_demo_addons",
        nameZh: "加麵",
        nameEn: "Extra Noodles",
        nameVi: "Thêm bánh phở",
        nameJa: "麺追加",
        nameKo: "면 추가",
        nameTh: "เพิ่มเส้น",
        nameMs: "Tambah mi",
        priceDelta: "30.00",
        sortOrder: 10,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.productModifierGroup.createMany({
    data: [
      {
        id: "pmg_demo_beef_pho_spice",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        productId: "prod_demo_beef_pho",
        modifierGroupId: "modgrp_demo_spice",
        sortOrder: 10,
      },
      {
        id: "pmg_demo_beef_pho_addons",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        productId: "prod_demo_beef_pho",
        modifierGroupId: "modgrp_demo_addons",
        sortOrder: 20,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.paymentMethodSetting.createMany({
    data: [
      {
        id: "pay_demo_cash",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        method: "CASH",
        displayName: "現金",
        visibility: "BOTH",
        sortOrder: 10,
      },
      {
        id: "pay_demo_line_pay",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        method: "LINE_PAY",
        displayName: "LINE Pay",
        visibility: "BOTH",
        sortOrder: 20,
      },
      {
        id: "pay_demo_jko_pay",
        organizationId: "org_demo_vietorder",
        branchId: "branch_demo_hq",
        method: "JKO_PAY",
        displayName: "街口支付",
        visibility: "BOTH",
        sortOrder: 30,
      },
    ],
    skipDuplicates: true,
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
