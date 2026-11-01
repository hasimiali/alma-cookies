import { BadRequestException, Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { AdminGuard, AdminRequest } from './auth';
import { Database } from './database';
import { pageQuery, pageResult } from './pagination';
import { allocate, catalogSchema, commandSchema, orderSchema, packingSchema, productionSchema, recipeSchema, sellingQuote, transitionSchema, type Allocation, type Catalog, type Lot } from './operations-domain';

type Data=Record<string,any>;
type Event={id:string;kind:string;data:Data;createdAt:Date};
const D=Prisma.Decimal;
const today=()=>new Date().toISOString().slice(0,10);
const total=(allocations:Allocation[])=>allocations.reduce((n,a)=>n.plus(a.cost),new D(0)).toFixed(2);
function json(value:unknown):Prisma.InputJsonValue {return JSON.parse(JSON.stringify(value));}
function consumed(events:Event[],field:string):Allocation[] {return events.flatMap(e=>e.data[field]??[]);}

@Controller('api')
export class PublicCatalogController {
  constructor(private readonly db:Database){}
  @Get('catalog')
  async catalog(){
    const document=await this.db.catalogDocument.findUnique({where:{id:'public'}});
    // Strict schema is also the public-field allowlist. Internal costs cannot leak.
    return document?catalogSchema.parse(document.data):null;
  }
}

@Controller('api/admin/operations')
@UseGuards(AdminGuard)
export class OperationsController {
  constructor(private readonly db:Database){}
  @Get()
  async list(){
    const [catalog,events]=await this.db.$transaction([this.db.catalogDocument.findUnique({where:{id:'public'}}),this.db.operation.findMany({orderBy:[{createdAt:'asc'},{id:'asc'}]})]);
    return {catalog:catalog?.data??null,events};
  }
  @Get('history')
  async history(@Query() query: unknown) {
    const {q, page, pageSize, kind, sort, direction} = pageQuery.extend({kind:z.enum(['RECIPE','PRODUCTION','PACKING','ORDER','DISPATCHED'])}).parse(query);
    const eventKind = kind === 'DISPATCHED' ? 'ORDER_STATUS' : kind;
    // JSON data is private. Search the complete ledger in PostgreSQL, not a
    // truncated client snapshot; all values remain bound SQL parameters.
    return this.db.$transaction(async tx => {
      const predicate = Prisma.sql`"kind" = ${eventKind} AND (${kind} <> 'DISPATCHED' OR "data"->>'status' = 'DISPATCHED') AND (strpos(lower("data"::text), lower(${q})) > 0 OR strpos(lower("id"), lower(${q})) > 0 OR (${kind} = 'DISPATCHED' AND "data"->>'orderId' IN (SELECT "id" FROM "Operation" WHERE "kind" = 'ORDER' AND strpos(lower("data"::text), lower(${q})) > 0)))`;
      const counts = await tx.$queryRaw<{total:bigint}[]>(Prisma.sql`SELECT count(*) AS total FROM "Operation" WHERE ${predicate}`);
      const total = Number(counts[0].total);
      const current = Math.min(page, Math.max(1, Math.ceil(total/pageSize)));
      const textFields = ['name','reference','batch','occurredAt','expiresAt'];
      const numericFields = ['yieldGrams','quantity','cost','subtotal','shipping'];
      const expression = textFields.includes(sort) ? Prisma.sql`lower("data"->>${sort})` : numericFields.includes(sort) ? Prisma.sql`("data"->>${sort})::numeric` : Prisma.sql`"createdAt"`;
      const order = direction === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`;
      const items = await tx.$queryRaw<Event[]>(Prisma.sql`SELECT "id", "kind", "data", "createdAt" FROM "Operation" WHERE ${predicate} ORDER BY ${expression} ${order} NULLS LAST, "id" DESC LIMIT ${pageSize} OFFSET ${(current-1)*pageSize}`);
      return pageResult(items,total,current,pageSize);
    }, {isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead});
  }
  @Post('catalog')
  async catalog(@Body() body:unknown,@Req() req:AdminRequest){
    const data=z.object({requestId:z.string().uuid(),catalog:catalogSchema}).strict().parse(body);
    return this.db.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(20261101)`;
      const result=await tx.catalogDocument.upsert({where:{id:'public'},create:{id:'public',data:json(data.catalog)},update:{data:json(data.catalog)}});
      await tx.operation.create({data:{requestId:data.requestId,kind:'CATALOG',data:{version:data.catalog.version},actorId:req.adminId}});
      await tx.audit.create({data:{actorId:req.adminId,action:'PUBLISH_CATALOG',entityId:'public',detail:{version:data.catalog.version}}});
      return result;
    });
  }
  @Post()
  async command(@Body() body:unknown,@Req() req:AdminRequest){
    const cmd=commandSchema.parse(body);
    return this.db.$transaction(async tx=>{
      // All stock-consuming commands share a DB lock, even across API processes.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(20261101)`;
      if(await tx.operation.findUnique({where:{requestId:cmd.requestId}}))throw new BadRequestException('Permintaan ini sudah tersimpan. Muat ulang daftar sebelum melanjutkan.');
      const raw=await tx.operation.findMany({orderBy:[{createdAt:'asc'},{id:'asc'}]});
      const events=raw as unknown as Event[];
      const document=await tx.catalogDocument.findUnique({where:{id:'public'}});
      if(!document)throw new BadRequestException('Terbitkan katalog sebelum mencatat operasional');
      const catalog=catalogSchema.parse(document.data);
      const receipts=await tx.stockEntry.findMany({include:{item:{include:{unit:true}}},orderBy:[{occurredAt:'asc'},{createdAt:'asc'},{id:'asc'}]});
      const materialUsed=consumed(events,'materialAllocations');
      async function physical(itemId:string,quantity:string,kind:'MATERIAL'|'PACKAGING',occurredAt=today()){
        const item=await tx.item.findUnique({where:{id:itemId},include:{unit:true}});
        if(!item||item.kind!==kind)throw new BadRequestException('Jenis barang tidak sesuai');
        if(item.unit.code==='pcs'&&!new D(quantity).isInteger())throw new BadRequestException('Jumlah pcs harus bulat');
        const lots:Lot[]=receipts.filter(r=>r.itemId===itemId&&r.occurredAt.toISOString().slice(0,10)<=occurredAt).map(r=>({id:r.id,quantity:r.quantity.toString(),cost:r.totalCost.toString(),expiresAt:r.expiresAt?.toISOString().slice(0,10)}));
        const result=allocate(lots,materialUsed,quantity,today());materialUsed.push(...result);return result;
      }
      let data:Data;
      try {
        if(cmd.kind==='RECIPE'){
          const input=recipeSchema.parse(cmd.data);
          if(!catalog.cookies.some(c=>c.id===input.cookieId))throw new Error('Kue tidak ditemukan');
          for(const ingredient of input.ingredients){const item=await tx.item.findUnique({where:{id:ingredient.itemId},include:{unit:true}});if(!item||item.kind!=='MATERIAL')throw new Error('Bahan resep tidak ditemukan');if(item.unit.code==='pcs'&&!new D(ingredient.quantity).isInteger())throw new Error('Bahan pcs harus bilangan bulat');}
          data={...input};
        }else if(cmd.kind==='PRODUCTION'){
          const input=productionSchema.parse(cmd.data);
          if(input.occurredAt>today()||input.expiresAt<today())throw new Error('Produksi harus bertanggal hari ini atau sebelumnya dan belum kedaluwarsa');
          const recipe=events.find(e=>e.id===input.recipeId&&e.kind==='RECIPE');if(!recipe)throw new Error('Resep tidak ditemukan');
          const materialAllocations:Allocation[]=[];
          for(const ingredient of recipe.data.ingredients){const quantity=new D(ingredient.quantity).mul(input.multiplier);if(quantity.decimalPlaces()>3)throw new Error('Kebutuhan bahan melebihi presisi 0.001');materialAllocations.push(...await physical(ingredient.itemId,quantity.toString(),'MATERIAL',input.occurredAt));}
          data={...input,cookieId:recipe.data.cookieId,recipeSnapshot:recipe.data,materialAllocations,cost:new D(total(materialAllocations)).plus(input.overhead).toFixed(2)};
        }else if(cmd.kind==='PACKING'){
          const input=packingSchema.parse(cmd.data);if(input.occurredAt>today())throw new Error('Tanggal pengemasan di masa depan');
          const v=catalog.variants.find(v=>v.id===input.variantId);if(!v)throw new Error('Varian tidak ditemukan');
          const lots:Lot[]=events.filter(e=>e.kind==='PRODUCTION'&&e.data.cookieId===v.cookieId&&e.data.occurredAt<=input.occurredAt).map(e=>({id:e.id,quantity:e.data.yieldGrams,cost:e.data.cost,expiresAt:e.data.expiresAt}));
          const cookieAllocations=allocate(lots,consumed(events,'cookieAllocations'),new D(v.grams).mul(input.quantity).toString(),today());
          const materialAllocations=await physical(input.packagingItemId,String(input.quantity),'PACKAGING',input.occurredAt);
          const expiresAt=cookieAllocations.map(a=>lots.find(l=>l.id===a.id)!.expiresAt!).sort()[0];
          data={...input,variantSnapshot:v,cookieAllocations,materialAllocations,expiresAt,cost:new D(total(cookieAllocations)).plus(total(materialAllocations)).toFixed(2)};
        }else if(cmd.kind==='ORDER'){
          const input=orderSchema.parse(cmd.data);const lines=input.selections.map(s=>sellingQuote(catalog,s));
          data={...input,lines,subtotal:lines.reduce((sum,l)=>sum+l.subtotal,0),status:'DRAFT'};
        }else{
          const input=transitionSchema.parse(cmd.data);const order=events.find(e=>e.id===input.orderId&&e.kind==='ORDER');if(!order)throw new Error('Pesanan tidak ditemukan');
          const last=events.filter(e=>e.kind==='ORDER_STATUS'&&e.data.orderId===order.id).at(-1);
          const status=last?.data.status??'DRAFT';
          if(!((status==='DRAFT'&&['CONFIRMED','CANCELLED'].includes(input.status))||(status==='CONFIRMED'&&['DISPATCHED','CANCELLED'].includes(input.status))))throw new Error('Perubahan status tidak diizinkan');
          if(input.status==='CONFIRMED'&&order.data.shipping===undefined)throw new Error('Ongkir harus dicatat (0 untuk ambil sendiri) sebelum konfirmasi');
          data={...input};
          if(input.status==='DISPATCHED'){
            const packedAllocations:Allocation[]=[];const materialAllocations:Allocation[]=[];
            const used=consumed(events,'packedAllocations');
            for(const line of order.data.lines){
              for(const slot of line.slots){
                const lots:Lot[]=events.filter(e=>e.kind==='PACKING'&&e.data.variantId===slot.id&&e.data.variantSnapshot.grams===slot.grams).map(e=>({id:e.id,quantity:String(e.data.quantity),cost:e.data.cost,expiresAt:e.data.expiresAt}));
                const allocations=allocate(lots,used,String(line.selection.quantity),today());used.push(...allocations);packedAllocations.push(...allocations);
              }
              if(line.selection.mode==='parcel'){
                const mapping=input.parcelPackaging.find(p=>p.parcelId===line.selection.container);if(!mapping)throw new Error('Pilih barang kemasan luar untuk setiap parcel');
                materialAllocations.push(...await physical(mapping.itemId,String(line.selection.quantity),'PACKAGING'));
              }
            }
            data={...data,packedAllocations,materialAllocations,cost:new D(total(packedAllocations)).plus(total(materialAllocations)).toFixed(2)};
          }
        }
      }catch(error){if(error instanceof z.ZodError)throw error;throw new BadRequestException(error instanceof Error?error.message:'Transaksi tidak valid');}
      const result=await tx.operation.create({data:{requestId:cmd.requestId,kind:cmd.kind,data:json(data),actorId:req.adminId,createdAt:new Date()}});
      await tx.audit.create({data:{actorId:req.adminId,action:cmd.kind,entityId:result.id,detail:{requestId:cmd.requestId}}});
      return result;
    },{timeout:20000});
  }
}
