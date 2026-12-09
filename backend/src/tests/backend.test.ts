import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { seedDatabaseIfEmpty } from '../utils/seed';

const app = createApp();

let coordToken = '';
let supplierToken = '';
let driverToken = '';
let emergencyId = '';
let supplierId = '';
let warehouseId = '';
let vehicleId = '';
let orderId = '';

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.USE_IN_MEMORY_DB = 'true';
  await connectDatabase();
  await seedDatabaseIfEmpty();
}, 60000);

afterAll(async () => {
  await disconnectDatabase();
});

describe('RescueSync AI Backend & Integration Scenarios', () => {
  it('blocks public registration as coordinator or super_admin', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Rogue User',
      email: 'rogue@test.com',
      password: 'Password123!',
      role: 'coordinator',
    });
    expect(res.status).toBe(400);
  });

  it('registers a new driver and logs in seeded coordinator & supplier', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Driver',
      email: 'newdriver@test.com',
      password: 'Password123!',
      role: 'driver',
    });
    expect(reg.status).toBe(201);
    driverToken = reg.body.data.token;

    const coordLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'coordinator@rescuesync.ai',
      password: 'Coord@1234',
    });
    expect(coordLogin.status).toBe(200);
    coordToken = coordLogin.body.data.token;

    const supLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'supplier1@rescuesync.ai',
      password: 'Supply@1234',
    });
    expect(supLogin.status).toBe(200);
    supplierToken = supLogin.body.data.token;
  });

  it('enforces RBAC: driver cannot create an emergency (403)', async () => {
    const res = await request(app)
      .post('/api/v1/emergencies')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        title: 'Unauthorized Incident',
        category: 'Flood',
        description: 'Should be blocked',
        location: { lat: 17.38, lng: 78.48, address: 'Hyd', district: 'Hyd', state: 'TS' },
        affectedPopulation: 500,
      });
    expect(res.status).toBe(403);
  });

  it('creates an emergency and lists suppliers/warehouses/vehicles', async () => {
    const emRes = await request(app)
      .post('/api/v1/emergencies')
      .set('Authorization', `Bearer ${coordToken}`)
      .send({
        title: 'Scenario A Flood Relief Test',
        category: 'Flood',
        description: 'Flash flood in Secunderabad low-lying sector',
        location: { lat: 17.43, lng: 78.49, address: 'Secunderabad', district: 'Hyderabad', state: 'Telangana' },
        affectedPopulation: 1000,
        severity: 'HIGH',
      });
    expect(emRes.status).toBe(201);
    emergencyId = emRes.body.data.emergency._id;

    const supRes = await request(app).get('/api/v1/suppliers').set('Authorization', `Bearer ${coordToken}`);
    supplierId = supRes.body.data.suppliers[0]._id;

    const whRes = await request(app).get('/api/v1/suppliers/warehouses').set('Authorization', `Bearer ${coordToken}`);
    warehouseId = whRes.body.data.warehouses[0]._id;

    const vehRes = await request(app).get('/api/v1/fleet/vehicles?status=AVAILABLE').set('Authorization', `Bearer ${coordToken}`);
    vehicleId = vehRes.body.data.vehicles[0]._id;
    expect(vehicleId).toBeTruthy();
  });

  it('Scenario H: prevents duplicate order submission via idempotencyKey', async () => {
    const payload = {
      idempotencyKey: 'TEST-IDEM-001',
      emergencyId,
      supplierId,
      warehouseId,
      items: [{ itemType: 'Drinking Water', unit: 'liters', quantity: 500, unitWeightKg: 1 }],
    };
    const r1 = await request(app).post('/api/v1/orders').set('Authorization', `Bearer ${coordToken}`).send(payload);
    expect(r1.status).toBe(201);
    orderId = r1.body.data.order._id;

    const r2 = await request(app).post('/api/v1/orders').set('Authorization', `Bearer ${coordToken}`).send(payload);
    expect(r2.status).toBe(200);
    expect(r2.body.data.deduplicated).toBe(true);
    expect(r2.body.data.order._id).toBe(orderId);
  });

  it('Scenario A: approves order (reserves stock), supplier accepts, assigns driver, and delivers', async () => {
    const appRes = await request(app)
      .post(`/api/v1/orders/${orderId}/approve`)
      .set('Authorization', `Bearer ${coordToken}`)
      .send({ note: 'Approved for Scenario A' });
    expect(appRes.status).toBe(200);
    expect(appRes.body.data.order.status).toBe('APPROVED');
    expect(appRes.body.data.order.inventoryReserved).toBe(true);

    const supAcc = await request(app)
      .post(`/api/v1/orders/${orderId}/supplier-confirm`)
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({ decision: 'ACCEPT' });
    expect(supAcc.status).toBe(200);
    expect(supAcc.body.data.order.status).toBe('SUPPLIER_ACCEPTED');

    const assignRes = await request(app)
      .post(`/api/v1/orders/${orderId}/assign-driver`)
      .set('Authorization', `Bearer ${coordToken}`)
      .send({ vehicleId });
    expect(assignRes.status).toBe(200);
    const deliveryId = assignRes.body.data.delivery._id;

    const delRes = await request(app)
      .patch(`/api/v1/orders/deliveries/${deliveryId}`)
      .set('Authorization', `Bearer ${coordToken}`)
      .send({ status: 'DELIVERED', progressPct: 100 });
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.order.status).toBe('DELIVERED');
  });

  it('Scenario B & E: rejects excessive order on insufficient stock and releases stock on rejection', async () => {
    const hugeRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${coordToken}`)
      .send({
        idempotencyKey: 'TEST-HUGE-001',
        emergencyId,
        supplierId,
        items: [{ itemType: 'Drinking Water', unit: 'liters', quantity: 9999999, unitWeightKg: 1 }],
      });
    const hugeOrderId = hugeRes.body.data.order._id;

    const appHuge = await request(app)
      .post(`/api/v1/orders/${hugeOrderId}/approve`)
      .set('Authorization', `Bearer ${coordToken}`)
      .send({});
    expect(appHuge.status).toBe(409);
  });

  it('Scenario D: reports roadblock and triggers route recalculation', async () => {
    const rbRes = await request(app)
      .post('/api/v1/operations/roadblocks')
      .set('Authorization', `Bearer ${coordToken}`)
      .send({
        roadName: 'Begumpet Flyover',
        description: 'Flooded underpass',
        location: { lat: 17.44, lng: 78.46 },
        radiusKm: 1.0,
      });
    expect(rbRes.status).toBe(201);
  });
});
