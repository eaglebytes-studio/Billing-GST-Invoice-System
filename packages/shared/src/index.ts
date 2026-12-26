import { z } from 'zod';

export const GstRate = z.union([z.literal(0), z.literal(5), z.literal(12), z.literal(18), z.literal(28)]);
export const InvoiceLine = z.object({ sku: z.string().min(1), quantity: z.number().int().positive(), unitPrice: z.number().nonnegative(), gstRate: GstRate });
export type TaxBreakup = { taxable: number; cgst: number; sgst: number; igst: number; total: number };
const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function calculateTax(lines: Array<z.infer<typeof InvoiceLine>>, sellerState: string, buyerState: string): TaxBreakup {
  return lines.reduce<TaxBreakup>((out, line) => {
    const taxable = money(line.quantity * line.unitPrice);
    const tax = money(taxable * line.gstRate / 100);
    out.taxable = money(out.taxable + taxable);
    if (sellerState === buyerState) { out.cgst = money(out.cgst + tax / 2); out.sgst = money(out.sgst + tax / 2); }
    else out.igst = money(out.igst + tax);
    out.total = money(out.taxable + out.cgst + out.sgst + out.igst); return out;
  }, { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 });
}
export type Batch = { id: string; expiry: Date; quantityOnHand: number; reservedQuantity?: number };
export function allocateFefo(batches: Batch[], requested: number, today = new Date()): Array<{ batchId: string; quantity: number }> {
  const available = batches.filter(b => b.expiry >= today && b.quantityOnHand - (b.reservedQuantity ?? 0) > 0).sort((a,b) => a.expiry.getTime() - b.expiry.getTime());
  const result: Array<{batchId:string;quantity:number}> = []; let remaining = requested;
  for (const batch of available) { if (!remaining) break; const quantity = Math.min(remaining, batch.quantityOnHand - (batch.reservedQuantity ?? 0)); result.push({batchId: batch.id, quantity}); remaining -= quantity; }
  if (remaining) throw new Error('INSUFFICIENT_STOCK'); return result;
}
export const permissions = { OWNER: ['*'], INVENTORY_MANAGER: ['product:write','stock:write','report:read'], CASHIER: ['invoice:write','stock:read','invoice:read'], ACCOUNTANT: ['invoice:read','report:read'] } as const;
