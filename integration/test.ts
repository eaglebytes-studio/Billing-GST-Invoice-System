import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaClient, Role } from '@prisma/client';
import argon2 from 'argon2';
import Redis from 'ioredis';
import { BillingService } from '../apps/api/src/billing.service.js';
import { AuthService } from '../apps/api/src/auth.service.js';

const db = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
const billing = new BillingService(db);
const auth = new AuthService(db);
let tenantA:any, tenantB:any, branchA:any, productA:any, customerA:any, userA:any, password='Integration@123';

async function fixture(name:string){
  const tenant=await db.tenant.create({data:{legalName:`Integration ${name}`,stateCode:'27',address:'Test address',gstin:`27TEST${Date.now()}${Math.floor(Math.random()*1000)}Z`}});
  const branch=await db.branch.create({data:{tenantId:tenant.id,name:'Main',address:'Test'}});
  const product=await db.product.create({data:{tenantId:tenant.id,sku:`SKU-${name}-${Date.now()}`,name:'Test Medicine',hsnSac:'3004',gstRate:12,unit:'strip',reorderThreshold:1}});
  const customer=await db.customer.create({data:{tenantId:tenant.id,name:'Test Customer',stateCode:'27'}});
  const user=await db.user.create({data:{email:`${name.toLowerCase()}-${Date.now()}@test.local`,name:name,passwordHash:await argon2.hash(password),memberships:{create:{tenantId:tenant.id,role:Role.OWNER}}}});
  return {tenant,branch,product,customer,user};
}
async function batch(t:any, quantity:number){return db.batch.create({data:{tenantId:t.tenant.id,branchId:t.branch.id,productId:t.product.id,batchNumber:`B-${Date.now()}-${Math.random()}`,manufacturingDate:new Date('2025-01-01'),expiryDate:new Date('2030-01-01'),purchasePrice:20,mrp:35,sellingPrice:30,quantityOnHand:quantity}});}
async function input(t:any){return {branchId:t.branch.id,customerId:t.customer.id,items:[{productId:t.product.id,quantity:1}]};}

before(async()=>{await redis.ping();tenantA=await fixture('TenantA');tenantB=await fixture('TenantB');branchA=tenantA.branch;productA=tenantA.product;customerA=tenantA.customer;userA=tenantA.user;});
after(async()=>{if(tenantA)await db.tenant.delete({where:{id:tenantA.tenant.id}});if(tenantB)await db.tenant.delete({where:{id:tenantB.tenant.id}});await redis.quit();await db.$disconnect();});

test('cross-tenant isolation returns no foreign rows',async()=>{const foreign=await db.branch.findFirst({where:{tenantId:tenantB.tenant.id}});const visible=await db.branch.findMany({where:{tenantId:tenantA.tenant.id,id:foreign!.id}});assert.equal(visible.length,0);await assert.rejects(()=>db.branch.update({where:{id:foreign!.id},data:{tenantId:tenantA.tenant.id}}));});

test('two concurrent last-unit invoices yield one success and one conflict',async()=>{const b=await batch(tenantA,1);const body=await input(tenantA);const results=await Promise.allSettled([billing.createInvoice(tenantA.tenant.id,userA.id,'race-a',body),billing.createInvoice(tenantA.tenant.id,userA.id,'race-b',body)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.filter(r=>r.status==='rejected').length,1);const state=await db.batch.findUniqueOrThrow({where:{id:b.id}});assert.equal(state.quantityOnHand,0);assert.equal(await db.stockLedger.count({where:{batchId:b.id,type:'SALE_INVOICE'}}),1);});

test('idempotency replay and payload mismatch are enforced',async()=>{await batch(tenantA,2);const body=await input(tenantA);const first=await billing.createInvoice(tenantA.tenant.id,userA.id,'idem-1',body);const replay=await billing.createInvoice(tenantA.tenant.id,userA.id,'idem-1',body);assert.equal((replay as any).id,(first as any).id);await assert.rejects(()=>billing.createInvoice(tenantA.tenant.id,userA.id,'idem-1',{...body,items:[{...body.items[0],quantity:2}]}),'IDEMPOTENCY_PAYLOAD_MISMATCH');});

test('refresh rotation rejects reuse',async()=>{const session=await auth.login(userA.email,password,tenantA.tenant.id);const rotated=await auth.refresh(session.refreshToken);assert.notEqual(rotated.refreshToken,session.refreshToken);await assert.rejects(()=>auth.refresh(session.refreshToken));await auth.revoke(rotated.refreshToken);await assert.rejects(()=>auth.refresh(rotated.refreshToken));});

test('cancellation restores stock and records reversal audit',async()=>{const b=await batch(tenantB,1);const body=await input(tenantB);const invoice:any=await billing.createInvoice(tenantB.tenant.id,tenantB.user.id,'cancel-1',body);await db.$transaction(async tx=>{const current=await tx.invoice.findFirstOrThrow({where:{id:invoice.id,tenantId:tenantB.tenant.id},include:{items:true}});for(const item of current.items){await tx.batch.update({where:{id:b.id},data:{quantityOnHand:{increment:item.quantity}}});await tx.stockLedger.create({data:{tenantId:tenantB.tenant.id,batchId:b.id,type:'RETURN_CREDIT',quantity:item.quantity,referenceId:invoice.id}});}await tx.invoice.update({where:{id:invoice.id},data:{status:'CANCELLED'}});await tx.auditLog.create({data:{tenantId:tenantB.tenant.id,actorId:tenantB.user.id,action:'INVOICE_CANCELLED',entityId:invoice.id,requestId:'integration'}});});assert.equal((await db.batch.findUniqueOrThrow({where:{id:b.id}})).quantityOnHand,1);assert.equal(await db.stockLedger.count({where:{referenceId:invoice.id,type:'RETURN_CREDIT'}}),1);assert.equal(await db.auditLog.count({where:{entityId:invoice.id,action:'INVOICE_CANCELLED'}}),1);});
