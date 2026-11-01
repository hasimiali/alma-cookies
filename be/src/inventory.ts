import { BadRequestException, Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminGuard, AdminRequest } from './auth';
import { Database } from './database';
import { itemSchema, stockSchema, supplierSchema, unitSchema } from './validation';
import { pageQuery, pageResult } from './pagination';

@Controller('api/admin')
@UseGuards(AdminGuard)
export class InventoryController {
  constructor(private readonly db: Database) {}
  @Get('dashboard')
  async dashboard() {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const until = new Date(today);
    until.setUTCDate(until.getUTCDate() + 30);
    const [entries, operations] = await this.db.$transaction([
      this.db.stockEntry.findMany({ where: { expiresAt: { lte: until } }, include: { item: { include: { unit: true } } }, orderBy: { expiresAt: 'asc' } }),
      this.db.operation.findMany({ select: { data: true } }),
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    const used = new Map<string, Prisma.Decimal>();
    for (const operation of operations) for (const allocation of (operation.data as { materialAllocations?: { id: string; quantity: string }[] }).materialAllocations ?? []) {
      used.set(allocation.id, (used.get(allocation.id) ?? new Prisma.Decimal(0)).plus(allocation.quantity));
    }
    const remaining = entries.map(entry => ({ ...entry, quantity: entry.quantity.minus(used.get(entry.id) ?? 0) })).filter(entry => entry.quantity.gt(0));
    return { expiringCount: remaining.filter(entry => entry.expiresAt! >= today).length, expiredCount: remaining.filter(entry => entry.expiresAt! < today).length, expiring: remaining.slice(0, 8) };
  }
  @Get('inventory')
  async inventory() {
    const [units, suppliers, items, totals, entries, operations, allReceipts] = await this.db.$transaction([
      this.db.unit.findMany({ orderBy: { code: 'asc' } }),
      this.db.supplier.findMany({ orderBy: { name: 'asc' } }),
      this.db.item.findMany({ include: { unit: true }, orderBy: { name: 'asc' } }),
      this.db.stockEntry.groupBy({ by: ['itemId'], orderBy: { itemId: 'asc' }, _sum: { quantity: true, totalCost: true } }),
      this.db.stockEntry.findMany({ include: { item: { include: { unit: true } }, supplier: true }, orderBy: { createdAt: 'desc' }, take: 100 }),
      this.db.operation.findMany({select:{data:true}}),
      this.db.stockEntry.findMany({select:{id:true,itemId:true}}),
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    const receiptItems = new Map(allReceipts.map(receipt => [receipt.id, receipt.itemId]));
    const consumed=new Map<string,Prisma.Decimal>();
    for(const operation of operations){
      const allocations=(operation.data as {materialAllocations?:{id:string;quantity:string}[]}).materialAllocations??[];
      for(const allocation of allocations){const itemId=receiptItems.get(allocation.id);if(itemId)consumed.set(itemId,(consumed.get(itemId)??new Prisma.Decimal(0)).plus(allocation.quantity));}
    }
    return { units, suppliers, items: items.map((item) => ({ ...item, quantity: new Prisma.Decimal(totals.find((t) => t.itemId === item.id)?._sum?.quantity??0).minus(consumed.get(item.id)??0).toString(), incomingCost: totals.find((t) => t.itemId === item.id)?._sum?.totalCost ?? '0' })), entries };
  }
  @Get('audit')
  audit() { return this.db.audit.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }); }
  @Get('lists/receipts')
  async receipts(@Query() query: unknown) {
    const {q, page, pageSize, sort, direction} = pageQuery.parse(query);
    const contains = { contains: q, mode: 'insensitive' as const };
    const where: Prisma.StockEntryWhereInput = q ? { OR: [
      { batch: contains }, { reference: contains }, { item: { name: contains } },
      { item: { sku: contains } }, { supplier: { name: contains } },
    ] } : {};
    return this.db.$transaction(async tx => {
      const total = await tx.stockEntry.count({where});
      const current = Math.min(page, Math.max(1, Math.ceil(total / pageSize)));
      const orderBy: Prisma.StockEntryOrderByWithRelationInput = sort === 'item' ? {item:{name:direction}} : ['occurredAt','quantity','totalCost','reference','createdAt'].includes(sort) ? {[sort]:direction} : {createdAt:'desc'};
      const items = await tx.stockEntry.findMany({where, include: {item: {include: {unit: true}}, supplier: true}, orderBy: [orderBy, {id: 'desc'}], skip: (current-1)*pageSize, take: pageSize});
      return pageResult(items, total, current, pageSize);
    }, {isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead});
  }
  @Get('lists/audit')
  async auditPage(@Query() query: unknown) {
    const {q, page, pageSize, sort, direction} = pageQuery.parse(query);
    const contains = { contains: q, mode: 'insensitive' as const };
    const where: Prisma.AuditWhereInput = q ? {OR: [{action: contains}, {actorId: contains}, {entityId: contains}]} : {};
    return this.db.$transaction(async tx => {
      const total = await tx.audit.count({where});
      const current = Math.min(page, Math.max(1, Math.ceil(total/pageSize)));
      const orderBy: Prisma.AuditOrderByWithRelationInput = ['createdAt','action','actorId','entityId'].includes(sort) ? {[sort]:direction} : {createdAt:'desc'};
      const items = await tx.audit.findMany({where, orderBy: [orderBy, {id: 'desc'}], skip: (current-1)*pageSize, take: pageSize});
      return pageResult(items,total,current,pageSize);
    }, {isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead});
  }
  @Post('units')
  async unit(@Body() body: unknown, @Req() req: AdminRequest) {
    const data = unitSchema.parse(body);
    return this.db.$transaction(async (tx) => {
      const result = await tx.unit.create({ data });
      await this.record(tx, req.adminId, 'CREATE_UNIT', result.id, data);
      return result;
    });
  }
  @Post('suppliers')
  async supplier(@Body() body: unknown, @Req() req: AdminRequest) {
    const data = supplierSchema.parse(body);
    return this.db.$transaction(async (tx) => {
      const result = await tx.supplier.create({ data });
      await this.record(tx, req.adminId, 'CREATE_SUPPLIER', result.id, data);
      return result;
    });
  }
  @Post('items')
  async item(@Body() body: unknown, @Req() req: AdminRequest) {
    const data = itemSchema.parse(body);
    return this.db.$transaction(async (tx) => {
      const unit = await tx.unit.findUnique({ where: { id: data.unitId } });
      if (!unit || (data.kind === 'MATERIAL' ? !['g','pcs'].includes(unit.code) : unit.code !== 'pcs')) throw new BadRequestException('Bahan memakai g atau pcs; kemasan memakai pcs');
      const result = await tx.item.create({ data });
      await this.record(tx, req.adminId, 'CREATE_ITEM', result.id, data);
      return result;
    });
  }
  @Post('stock')
  async stock(@Body() body: unknown, @Req() req: AdminRequest) {
    const data = stockSchema.parse(body);
    return this.db.$transaction(async (tx) => {
      const item = await tx.item.findUnique({ where: { id: data.itemId }, include: { unit: true } });
      if (!item) throw new BadRequestException('Barang tidak ditemukan');
      if (item.unit.code === 'pcs' && !new Prisma.Decimal(data.quantity).isInteger()) throw new BadRequestException('Jumlah kemasan harus bilangan bulat');
      // Unique requestId rejects accidental duplicate submissions atomically.
      // Entries are append-only: no balances or historical costs are overwritten.
      const result = await tx.stockEntry.create({ data: {
        ...data,
        quantity: new Prisma.Decimal(data.quantity),
        totalCost: new Prisma.Decimal(data.totalCost),
        occurredAt: new Date(data.occurredAt),
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        actorId: req.adminId,
      } });
      await this.record(tx, req.adminId, `STOCK_${data.kind}`, result.id, data);
      return result;
    });
  }
  private record(tx: Prisma.TransactionClient, actorId: string, action: string, entityId: string, detail: Prisma.InputJsonObject) {
    return tx.audit.create({ data: { actorId, action, entityId, detail } });
  }
}
