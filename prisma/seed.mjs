import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const organizationId = "org_demo_vietorder";
const hqBranchId = "branch_demo_hq";
const branch01Id = "branch_demo_01";
const demoPassword = "ChangeMe123!";

async function upsertUser({ id, branchId, role, name, email }) {
  const passwordHash = await bcrypt.hash(demoPassword, 10);
  const user = await prisma.user.upsert({
    where: {
      organizationId_email: {
        organizationId,
        email,
      },
    },
    update: {
      name,
      passwordHash,
      isActive: true,
    },
    create: {
      id,
      organizationId,
      name,
      email,
      passwordHash,
      isActive: true,
    },
  });

  await prisma.userBranchRole.upsert({
    where: {
      userId_branchId_role: {
        userId: user.id,
        branchId,
        role,
      },
    },
    update: {
      isActive: true,
    },
    create: {
      id: `role_${id}_${role.toLowerCase()}`,
      userId: user.id,
      branchId,
      role,
      isActive: true,
    },
  });
}

async function main() {
  await prisma.organization.upsert({
    where: { id: organizationId },
    update: {
      name: "VietOrder Demo HQ",
      status: "ACTIVE",
    },
    create: {
      id: organizationId,
      name: "VietOrder Demo HQ",
      status: "ACTIVE",
    },
  });

  await prisma.branch.createMany({
    data: [
      {
        id: hqBranchId,
        organizationId,
        code: "HQ",
        name: "Headquarters Demo",
        timezone: "Asia/Taipei",
        currency: "TWD",
      },
      {
        id: branch01Id,
        organizationId,
        code: "BR01",
        name: "Branch 01 Demo",
        timezone: "Asia/Taipei",
        currency: "TWD",
      },
    ],
    skipDuplicates: true,
  });

  await upsertUser({
    id: "user_demo_hq_owner",
    branchId: hqBranchId,
    role: "OWNER",
    name: "HQ Owner",
    email: "hq-owner@vietorder.local",
  });
  await upsertUser({
    id: "user_demo_hq_manager",
    branchId: hqBranchId,
    role: "MANAGER",
    name: "HQ Manager",
    email: "hq-manager@vietorder.local",
  });
  await upsertUser({
    id: "user_demo_hq_staff",
    branchId: hqBranchId,
    role: "STAFF",
    name: "HQ Staff",
    email: "hq-staff@vietorder.local",
  });
  await upsertUser({
    id: "user_demo_hq_kitchen",
    branchId: hqBranchId,
    role: "KITCHEN",
    name: "HQ Kitchen",
    email: "hq-kitchen@vietorder.local",
  });
  await upsertUser({
    id: "user_demo_branch_owner",
    branchId: branch01Id,
    role: "OWNER",
    name: "Branch 01 Owner",
    email: "branch01-owner@vietorder.local",
  });
  await upsertUser({
    id: "user_demo_branch_staff",
    branchId: branch01Id,
    role: "STAFF",
    name: "Branch 01 Staff",
    email: "branch01-staff@vietorder.local",
  });

  await prisma.productCategory.createMany({
    data: [
      {
        id: "cat_demo_hq_pho",
        organizationId,
        branchId: hqBranchId,
        nameZh: "Pho",
        nameEn: "Pho",
        nameVi: "Pho",
        nameJa: "Pho",
        nameKo: "Pho",
        nameTh: "Pho",
        nameMs: "Pho",
        sortOrder: 10,
      },
      {
        id: "cat_demo_hq_drinks",
        organizationId,
        branchId: hqBranchId,
        nameZh: "Drinks",
        nameEn: "Drinks",
        nameVi: "Drinks",
        nameJa: "Drinks",
        nameKo: "Drinks",
        nameTh: "Drinks",
        nameMs: "Drinks",
        sortOrder: 20,
      },
      {
        id: "cat_demo_br01_snacks",
        organizationId,
        branchId: branch01Id,
        nameZh: "Snacks",
        nameEn: "Snacks",
        nameVi: "Snacks",
        nameJa: "Snacks",
        nameKo: "Snacks",
        nameTh: "Snacks",
        nameMs: "Snacks",
        sortOrder: 10,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.product.createMany({
    data: [
      {
        id: "prod_demo_beef_pho",
        organizationId,
        branchId: hqBranchId,
        categoryId: "cat_demo_hq_pho",
        nameZh: "Beef Pho",
        nameEn: "Beef Pho",
        nameVi: "Pho bo",
        nameJa: "Beef Pho",
        nameKo: "Beef Pho",
        nameTh: "Beef Pho",
        nameMs: "Pho daging lembu",
        price: "150.00",
        sortOrder: 10,
      },
      {
        id: "prod_demo_chicken_pho",
        organizationId,
        branchId: hqBranchId,
        categoryId: "cat_demo_hq_pho",
        nameZh: "Chicken Pho",
        nameEn: "Chicken Pho",
        nameVi: "Pho ga",
        nameJa: "Chicken Pho",
        nameKo: "Chicken Pho",
        nameTh: "Chicken Pho",
        nameMs: "Pho ayam",
        price: "140.00",
        sortOrder: 20,
      },
      {
        id: "prod_demo_iced_tea",
        organizationId,
        branchId: hqBranchId,
        categoryId: "cat_demo_hq_drinks",
        nameZh: "Iced Tea",
        nameEn: "Iced Tea",
        nameVi: "Tra da",
        nameJa: "Iced Tea",
        nameKo: "Iced Tea",
        nameTh: "Iced Tea",
        nameMs: "Teh ais",
        price: "35.00",
        sortOrder: 10,
      },
      {
        id: "prod_demo_branch_roll",
        organizationId,
        branchId: branch01Id,
        categoryId: "cat_demo_br01_snacks",
        nameZh: "Branch Spring Roll",
        nameEn: "Branch Spring Roll",
        nameVi: "Cha gio",
        nameJa: "Spring Roll",
        nameKo: "Spring Roll",
        nameTh: "Spring Roll",
        nameMs: "Popia",
        price: "80.00",
        sortOrder: 10,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.modifierGroup.createMany({
    data: [
      {
        id: "modgrp_demo_spice",
        organizationId,
        branchId: hqBranchId,
        nameZh: "Spice Level",
        nameEn: "Spice Level",
        nameVi: "Muc cay",
        nameJa: "Spice Level",
        nameKo: "Spice Level",
        nameTh: "Spice Level",
        nameMs: "Tahap pedas",
        selectionMode: "SINGLE",
        isRequired: false,
        minSelect: 0,
        maxSelect: 1,
        sortOrder: 10,
      },
      {
        id: "modgrp_demo_addons",
        organizationId,
        branchId: hqBranchId,
        nameZh: "Add-ons",
        nameEn: "Add-ons",
        nameVi: "Mon them",
        nameJa: "Add-ons",
        nameKo: "Add-ons",
        nameTh: "Add-ons",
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
        organizationId,
        branchId: hqBranchId,
        modifierGroupId: "modgrp_demo_spice",
        nameZh: "Mild",
        nameEn: "Mild",
        nameVi: "It cay",
        nameJa: "Mild",
        nameKo: "Mild",
        nameTh: "Mild",
        nameMs: "Kurang pedas",
        priceDelta: "0.00",
        sortOrder: 10,
      },
      {
        id: "moditem_demo_spicy",
        organizationId,
        branchId: hqBranchId,
        modifierGroupId: "modgrp_demo_spice",
        nameZh: "Spicy",
        nameEn: "Spicy",
        nameVi: "Cay",
        nameJa: "Spicy",
        nameKo: "Spicy",
        nameTh: "Spicy",
        nameMs: "Pedas",
        priceDelta: "0.00",
        sortOrder: 20,
      },
      {
        id: "moditem_demo_extra_noodles",
        organizationId,
        branchId: hqBranchId,
        modifierGroupId: "modgrp_demo_addons",
        nameZh: "Extra Noodles",
        nameEn: "Extra Noodles",
        nameVi: "Them banh pho",
        nameJa: "Extra Noodles",
        nameKo: "Extra Noodles",
        nameTh: "Extra Noodles",
        nameMs: "Tambah mi",
        priceDelta: "30.00",
        sortOrder: 10,
      },
      {
        id: "moditem_demo_extra_meat",
        organizationId,
        branchId: hqBranchId,
        modifierGroupId: "modgrp_demo_addons",
        nameZh: "Extra Meat",
        nameEn: "Extra Meat",
        nameVi: "Them thit",
        nameJa: "Extra Meat",
        nameKo: "Extra Meat",
        nameTh: "Extra Meat",
        nameMs: "Tambah daging",
        priceDelta: "60.00",
        sortOrder: 20,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.productModifierGroup.createMany({
    data: [
      {
        id: "pmg_demo_beef_pho_spice",
        organizationId,
        branchId: hqBranchId,
        productId: "prod_demo_beef_pho",
        modifierGroupId: "modgrp_demo_spice",
        sortOrder: 10,
      },
      {
        id: "pmg_demo_beef_pho_addons",
        organizationId,
        branchId: hqBranchId,
        productId: "prod_demo_beef_pho",
        modifierGroupId: "modgrp_demo_addons",
        sortOrder: 20,
      },
      {
        id: "pmg_demo_chicken_pho_spice",
        organizationId,
        branchId: hqBranchId,
        productId: "prod_demo_chicken_pho",
        modifierGroupId: "modgrp_demo_spice",
        sortOrder: 10,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.paymentMethodSetting.createMany({
    data: [
      {
        id: "pay_demo_cash",
        organizationId,
        branchId: hqBranchId,
        method: "CASH",
        displayName: "Cash",
        visibility: "BOTH",
        sortOrder: 10,
      },
      {
        id: "pay_demo_line_pay",
        organizationId,
        branchId: hqBranchId,
        method: "LINE_PAY",
        displayName: "LINE Pay",
        visibility: "BOTH",
        sortOrder: 20,
      },
      {
        id: "pay_demo_jko_pay",
        organizationId,
        branchId: hqBranchId,
        method: "JKO_PAY",
        displayName: "JKO Pay",
        visibility: "BOTH",
        sortOrder: 30,
      },
      {
        id: "pay_demo_branch_cash",
        organizationId,
        branchId: branch01Id,
        method: "CASH",
        displayName: "Branch Cash",
        visibility: "BOTH",
        sortOrder: 10,
      },
    ],
    skipDuplicates: true,
  });

  console.log(`Seeded demo data. Password for all demo users: ${demoPassword}`);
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
