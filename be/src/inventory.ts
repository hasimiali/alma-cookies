import { BadRequestException, Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminGuard, AdminRequest } from './auth';
import { Database } from './database';
import { itemSchema, stockSchema, supplierSchema, unitSchema } from './validation';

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
    const [expiringCount, expiredCount, expiring] = await this.db.$transaction([
      this.db.stockEntry.count({ where: { expiresAt: { gte: today, lte: until } } }),
      this.db.stockEntry.count({ where: { expiresAt: { lt: today } } }),
      this.db.stockEntry.findMany({ where: { expiresAt: { lte: until } }, include: { item: { include: { unit: true } } }, orderBy: { expiresAt: 'asc' }, take: 8 }),
    ]);
    return { expiringCount, expiredCount, expiring };
  }
  @Get('inventory')
  async inventory() {
    const [units, suppliers, items, totals, entries] = await this.db.$transaction([
      this.db.unit.findMany({ orderBy: { code: 'asc' } }),
      this.db.supplier.findMany({ orderBy: { name: 'asc' } }),
      this.db.item.findMany({ include: { unit: true }, orderBy: { name: 'asc' } }),
      this.db.stockEntry.groupBy({ by: ['itemId'], orderBy: { itemId: 'asc' }, _sum: { quantity: true, totalCost: true } }),
      this.db.stockEntry.findMany({ include: { item: { include: { unit: true } }, supplier: true }, orderBy: { createdAt: 'desc' }, take: 100 }),
    ]);
    return { units, suppliers, items: items.map((item) => ({ ...item, quantity: totals.find((t) => t.itemId === item.id)?._sum?.quantity ?? '0', incomingCost: totals.find((t) => t.itemId === item.id)?._sum?.totalCost ?? '0' })), entries };
  }
  @Get('audit')
  audit() { return this.db.audit.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }); }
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
      if (!unit || (data.kind === 'MATERIAL' ? unit.code !== 'g' : unit.code !== 'pcs')) throw new BadRequestException('Bahan memakai gram; kemasan memakai pcs');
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
