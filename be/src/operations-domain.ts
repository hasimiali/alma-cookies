import { Prisma } from '@prisma/client';
import { z } from 'zod';

const D=Prisma.Decimal;
const text=z.string().trim().min(1).max(160);
const key=z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
export const amount=z.string().regex(/^(?:0|[1-9]\d{0,9})(?:\.\d{1,3})?$/).refine(v=>new D(v).gt(0),'Jumlah harus positif');
const money=z.string().regex(/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/);
const variant=z.object({id:key,cookieId:key,jarId:key,grams:z.number().int().min(1).max(10000),price:z.number().int().min(1000).max(100000000)}).strict();
export const catalogSchema=z.object({
  version:text,
  cookies:z.array(z.object({id:key,name:text}).strict()).min(1).max(100),
  jars:z.array(z.object({id:key,name:text,code:z.string().max(100)}).strict()).min(1).max(100),
  variants:z.array(variant).min(1).max(2000),
  parcels:z.array(z.object({id:key,name:text,jars:z.array(key).min(2).max(12),packagingPrice:z.number().int().min(0).max(100000000)}).strict()).max(200),
}).strict().superRefine((c,ctx)=>{
  for(const list of [c.cookies,c.jars,c.variants,c.parcels])if(new Set(list.map(v=>v.id)).size!==list.length)ctx.addIssue({code:'custom',message:'ID duplikat'});
  if(new Set(c.variants.map(v=>`${v.cookieId}:${v.jarId}`)).size!==c.variants.length)ctx.addIssue({code:'custom',message:'Kombinasi kue/toples duplikat'});
  if(c.variants.some(v=>!c.cookies.some(x=>x.id===v.cookieId)||!c.jars.some(x=>x.id===v.jarId))||c.parcels.some(p=>p.jars.some(j=>!c.jars.some(x=>x.id===j))))ctx.addIssue({code:'custom',message:'Referensi katalog tidak valid'});
});
export type Catalog=z.infer<typeof catalogSchema>;
export const selectionSchema=z.object({mode:z.enum(['jar','parcel']),container:key,cookies:z.array(key).min(1).max(12),quantity:z.number().int().min(1).max(99)}).strict();
export function sellingQuote(c:Catalog,s:z.infer<typeof selectionSchema>) {
  const parcel=s.mode==='parcel'?c.parcels.find(p=>p.id===s.container):undefined;
  const jars=s.mode==='jar'&&c.jars.some(j=>j.id===s.container)?[s.container]:parcel?.jars;
  if(!jars||jars.length!==s.cookies.length)throw new Error('Struktur pilihan tidak valid');
  const slots=jars.map((j,i)=>{
    const v=c.variants.find(v=>v.jarId===j&&v.cookieId===s.cookies[i]);
    if(!v)throw new Error('Varian tidak tersedia');
    return {...v,cookie:c.cookies.find(k=>k.id===v.cookieId)!.name,jar:c.jars.find(k=>k.id===j)!.name};
  });
  const packaging=parcel?.packagingPrice??0;
  return {selection:s,name:parcel?.name??slots[0].jar,slots,packaging,subtotal:slots.reduce((n,v)=>n+v.price,packaging)*s.quantity};
}
export type Lot={id:string;quantity:string;cost:string;expiresAt?:string|null};
export type Allocation={id:string;quantity:string;cost:string};
/** Allocate FIFO in caller-supplied stable chronological order. No floats. */
export function allocate(lots:Lot[],used:Allocation[],quantity:string,today:string) {
  let remaining=new D(quantity); const allocations:Allocation[]=[];
  if(!remaining.gt(0))throw new Error('Jumlah harus positif');
  for(const lot of lots) {
    if(lot.expiresAt&&lot.expiresAt<today)continue;
    const taken=used.filter(u=>u.id===lot.id).reduce((n,u)=>n.plus(u.quantity),new D(0));
    const available=new D(lot.quantity).minus(taken);
    if(available.lte(0))continue;
    const qty=D.min(available,remaining);
    // Difference of rounded cumulative cost prevents penny drift at exhaustion.
    const cost=new D(lot.cost).mul(taken.plus(qty)).div(lot.quantity).toDecimalPlaces(2).minus(new D(lot.cost).mul(taken).div(lot.quantity).toDecimalPlaces(2));
    allocations.push({id:lot.id,quantity:qty.toString(),cost:cost.toFixed(2)});
    remaining=remaining.minus(qty);if(remaining.eq(0))break;
  }
  if(remaining.gt(0))throw new Error('Stok layak pakai tidak cukup');
  return allocations;
}
export const recipeSchema=z.object({cookieId:key,name:text,yieldGrams:amount,ingredients:z.array(z.object({itemId:z.string().uuid(),quantity:amount}).strict()).min(1).max(100)}).strict().refine(v=>new Set(v.ingredients.map(i=>i.itemId)).size===v.ingredients.length,'Bahan duplikat');
export const productionSchema=z.object({recipeId:z.string().uuid(),multiplier:amount,yieldGrams:amount,overhead:money,batch:text,occurredAt:z.iso.date(),expiresAt:z.iso.date()}).strict().refine(v=>v.expiresAt>=v.occurredAt,'Tanggal batch tidak valid');
export const packingSchema=z.object({variantId:key,quantity:z.number().int().min(1).max(10000),packagingItemId:z.string().uuid(),batch:text,occurredAt:z.iso.date()}).strict();
export const orderSchema=z.object({customer:text,reference:text,selections:z.array(selectionSchema).min(1).max(20),shipping:money.optional(),note:z.string().max(500).optional()}).strict();
export const transitionSchema=z.object({orderId:z.string().uuid(),status:z.enum(['CONFIRMED','DISPATCHED','CANCELLED']),parcelPackaging:z.array(z.object({parcelId:key,itemId:z.string().uuid()}).strict()).max(20).default([])}).strict();
export const commandSchema=z.object({requestId:z.string().uuid(),kind:z.enum(['RECIPE','PRODUCTION','PACKING','ORDER','ORDER_STATUS']),data:z.unknown()}).strict();
