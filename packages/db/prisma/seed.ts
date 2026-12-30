import { PrismaClient, Role } from '@prisma/client';
import argon2 from 'argon2';

const db = new PrismaClient();

async function seedProductionOwner() {
  const email = process.env.INITIAL_OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_OWNER_PASSWORD;
  const legalName = process.env.INITIAL_TENANT_NAME?.trim();
  const stateCode = process.env.INITIAL_TENANT_STATE_CODE?.trim();
  const address = process.env.INITIAL_TENANT_ADDRESS?.trim();
  const gstin = process.env.INITIAL_TENANT_GSTIN?.trim();

  if (!email || !password || !legalName || !stateCode || !address) {
    throw new Error('Production bootstrap requires the initial owner and tenant environment variables.');
  }
  if (!/^\d{2}$/.test(stateCode)) {
    throw new Error('INITIAL_TENANT_STATE_CODE must be a two-digit GST state code.');
  }
  if (password.length < 16) {
    throw new Error('INITIAL_OWNER_PASSWORD must be at least 16 characters.');
  }

  const existingUser = await db.user.findUnique({
    where: { email },
    include: { memberships: true },
  });
  if (existingUser) {
    if (!existingUser.memberships.some((membership) => membership.role === Role.OWNER)) {
      throw new Error('INITIAL_OWNER_EMAIL already belongs to a non-owner account.');
    }
    if (!(await argon2.verify(existingUser.passwordHash, password))) {
      const passwordHash = await argon2.hash(password);
      await db.user.update({ where: { id: existingUser.id }, data: { passwordHash } });
    }
    return;
  }

  const passwordHash = await argon2.hash(password);
  await db.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        legalName,
        stateCode,
        address,
        ...(gstin ? { gstin } : {}),
        branches: { create: { name: 'Main Store', address } },
      },
    });
    const user = await tx.user.create({
      data: { email, passwordHash, name: 'Owner' },
    });
    await tx.tenantMembership.create({
      data: { tenantId: tenant.id, userId: user.id, role: Role.OWNER },
    });
  });
}

async function seedDemo() {
  const passwordHash = await argon2.hash(process.env.DEMO_PASSWORD ?? 'Demo@12345');
  const tenant = await db.tenant.upsert({
    where: { gstin: '27AABCL1234P1Z5' },
    update: {},
    create: {
      gstin: '27AABCL1234P1Z5',
      legalName: 'LedgerPulse Pharmacy Demo',
      stateCode: '27',
      address: 'MG Road, Pune, Maharashtra',
      branches: { create: { name: 'Main Store', address: 'MG Road, Pune' } },
    },
    include: { branches: true },
  });
  const branch = tenant.branches[0];

  for (const [email, role] of [
    ['owner@ledgerpulse.local', Role.OWNER],
    ['inventory@ledgerpulse.local', Role.INVENTORY_MANAGER],
    ['cashier@ledgerpulse.local', Role.CASHIER],
    ['accounts@ledgerpulse.local', Role.ACCOUNTANT],
  ] as const) {
    const user = await db.user.upsert({
      where: { email },
      update: {},
      create: { email, passwordHash, name: role.replace('_', ' ') },
    });
    await db.tenantMembership.upsert({
      where: { tenantId_userId: { tenantId: tenant.id, userId: user.id } },
      update: { role },
      create: { tenantId: tenant.id, userId: user.id, role },
    });
  }

  const product = await db.product.upsert({
    where: { tenantId_sku: { tenantId: tenant.id, sku: 'PCM500' } },
    update: {},
    create: {
      tenantId: tenant.id,
      sku: 'PCM500',
      name: 'Paracetamol 500mg',
      hsnSac: '3004',
      gstRate: 12,
      unit: 'strip',
      reorderThreshold: 20,
    },
  });
  await db.batch.upsert({
    where: {
      tenantId_branchId_productId_batchNumber: {
        tenantId: tenant.id,
        branchId: branch.id,
        productId: product.id,
        batchNumber: 'PCM-NEAR-01',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      branchId: branch.id,
      productId: product.id,
      batchNumber: 'PCM-NEAR-01',
      manufacturingDate: new Date('2025-01-01'),
      expiryDate: new Date('2027-02-01'),
      purchasePrice: 20,
      mrp: 35,
      sellingPrice: 30,
      quantityOnHand: 12,
    },
  });
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    await seedProductionOwner();
    console.log('Production owner is ready.');
  } else {
    await seedDemo();
    console.log('Demo tenant is ready.');
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
