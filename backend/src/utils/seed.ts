import { User } from '../models/User';
import { Supplier } from '../models/Supplier';
import { Warehouse } from '../models/Warehouse';
import { Inventory } from '../models/Inventory';
import { Vehicle } from '../models/Vehicle';
import { Driver } from '../models/Driver';
import { Emergency } from '../models/Emergency';
import { HazardZone } from '../models/HazardZone';
import { Roadblock } from '../models/Roadblock';
import { Notification } from '../models/Notification';
import { WeatherRecord } from '../models/WeatherRecord';
import { logger } from './logger';

export async function seedDatabaseIfEmpty(): Promise<void> {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    logger.info('Database already seeded; skipping seed');
    return;
  }

  logger.info('Seeding RescueSync AI database with initial Hyderabad disaster network...');

  // 1. Privileged + Operational Users
  const mounikaAdmin = await User.create({
    name: 'Mounika Chowdary (Lead Architect)',
    email: 'chiralamounikachowdary24@gmail.com',
    passwordHash: 'Mounika@1234',
    role: 'super_admin',
    organization: 'RescueSync AI National EOC',
    phone: '+91-9849000000',
  });

  const superAdmin = await User.create({
    name: 'Dr. Arjun Rao (Admin)',
    email: 'admin@rescuesync.ai',
    passwordHash: 'Admin@1234',
    role: 'super_admin',
    organization: 'NDMA National Command',
    phone: '+91-9849000001',
  });

  const coordinator = await User.create({
    name: 'Meera Nair (Coordinator)',
    email: 'coordinator@rescuesync.ai',
    passwordHash: 'Coord@1234',
    role: 'coordinator',
    organization: 'Telangana State EOC',
    phone: '+91-9849000002',
  });

  const supplierUser1 = await User.create({
    name: 'Deccan Relief Logistics',
    email: 'supplier1@rescuesync.ai',
    passwordHash: 'Supply@1234',
    role: 'supplier',
    organization: 'Deccan Relief Logistics Pvt Ltd',
    phone: '+91-9849000003',
  });

  const supplierUser2 = await User.create({
    name: 'MedCare & Aqua Aid',
    email: 'supplier2@rescuesync.ai',
    passwordHash: 'Supply@1234',
    role: 'supplier',
    organization: 'MedCare & Aqua Aid Foundation',
    phone: '+91-9849000004',
  });

  const driverUser1 = await User.create({
    name: 'Vikram Singh',
    email: 'driver1@rescuesync.ai',
    passwordHash: 'Driver@1234',
    role: 'driver',
    organization: 'RapidFleet Unit 1',
    phone: '+91-9849000005',
  });

  const driverUser2 = await User.create({
    name: 'Karthik Reddy',
    email: 'driver2@rescuesync.ai',
    passwordHash: 'Driver@1234',
    role: 'driver',
    organization: 'RapidFleet Unit 2',
    phone: '+91-9849000006',
  });

  // 2. Suppliers & Warehouses
  const sup1 = await Supplier.create({
    userId: supplierUser1._id,
    name: 'Deccan Relief Logistics',
    registrationNumber: 'SUP-HYD-001',
    contactEmail: supplierUser1.email,
    contactPhone: '+91-9849000003',
    location: {
      lat: 17.4435,
      lng: 78.3772,
      address: 'HITEC City Logistics Park, Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
    },
    categories: ['Water', 'Food', 'Shelter', 'Clothing'],
    reliabilityScore: 0.96,
  });

  const sup2 = await Supplier.create({
    userId: supplierUser2._id,
    name: 'MedCare & Aqua Aid',
    registrationNumber: 'SUP-HYD-002',
    contactEmail: supplierUser2.email,
    contactPhone: '+91-9849000004',
    location: {
      lat: 17.4399,
      lng: 78.4983,
      address: 'Secunderabad Depot Road',
      city: 'Hyderabad',
      state: 'Telangana',
    },
    categories: ['Water', 'Medical', 'Food', 'Equipment'],
    reliabilityScore: 0.93,
  });

  const wh1 = await Warehouse.create({
    supplierId: sup1._id,
    name: 'Madhapur Central Hub',
    code: 'WH-HYD-MAD-01',
    location: sup1.location,
    capacitySqFt: 35000,
  });

  const wh2 = await Warehouse.create({
    supplierId: sup2._id,
    name: 'Secunderabad Medical & Water Depot',
    code: 'WH-HYD-SEC-02',
    location: sup2.location,
    capacitySqFt: 24000,
  });

  // 3. Inventory
  await Inventory.insertMany([
    {
      supplierId: sup1._id,
      warehouseId: wh1._id,
      itemType: 'Drinking Water',
      category: 'Water',
      unit: 'liters',
      unitWeightKg: 1,
      totalQty: 12000,
      reservedQty: 0,
      availableQty: 12000,
      minThreshold: 1000,
    },
    {
      supplierId: sup1._id,
      warehouseId: wh1._id,
      itemType: 'Food Packets',
      category: 'Food',
      unit: 'packs',
      unitWeightKg: 0.5,
      totalQty: 8000,
      reservedQty: 0,
      availableQty: 8000,
      minThreshold: 500,
    },
    {
      supplierId: sup1._id,
      warehouseId: wh1._id,
      itemType: 'Blankets',
      category: 'Clothing',
      unit: 'units',
      unitWeightKg: 1.2,
      totalQty: 3000,
      reservedQty: 0,
      availableQty: 3000,
      minThreshold: 200,
    },
    {
      supplierId: sup2._id,
      warehouseId: wh2._id,
      itemType: 'Medical Kits',
      category: 'Medical',
      unit: 'kits',
      unitWeightKg: 2.5,
      totalQty: 1500,
      reservedQty: 0,
      availableQty: 1500,
      minThreshold: 100,
    },
    {
      supplierId: sup2._id,
      warehouseId: wh2._id,
      itemType: 'Drinking Water',
      category: 'Water',
      unit: 'liters',
      unitWeightKg: 1,
      totalQty: 9000,
      reservedQty: 0,
      availableQty: 9000,
      minThreshold: 800,
    },
    {
      supplierId: sup2._id,
      warehouseId: wh2._id,
      itemType: 'Temporary Shelters',
      category: 'Shelter',
      unit: 'tents',
      unitWeightKg: 18,
      totalQty: 250,
      reservedQty: 0,
      availableQty: 250,
      minThreshold: 20,
    },
  ]);

  // 4. Drivers & Vehicles
  const drv1 = await Driver.create({
    userId: driverUser1._id,
    licenseNumber: 'TS09-2021-004812',
    phone: '+91-9849000005',
    isAvailable: true,
    currentLocation: { lat: 17.435, lng: 78.395, updatedAt: new Date(), isSimulated: true },
  });

  const drv2 = await Driver.create({
    userId: driverUser2._id,
    licenseNumber: 'TS10-2020-009123',
    phone: '+91-9849000006',
    isAvailable: true,
    currentLocation: { lat: 17.425, lng: 78.492, updatedAt: new Date(), isSimulated: true },
  });

  const veh1 = await Vehicle.create({
    registrationNumber: 'TS09ER4501',
    type: 'Heavy_Carrier',
    capacityKg: 12000,
    driverId: drv1._id,
    currentLocation: { lat: 17.435, lng: 78.395, label: 'Madhapur Staging Yard', isSimulated: true },
    status: 'AVAILABLE',
    fuelLevelPct: 94,
    terrainCapabilities: ['Urban', 'Highway', 'Flooded_Shallow'],
  });

  const veh2 = await Vehicle.create({
    registrationNumber: 'TS10ER8820',
    type: 'Truck',
    capacityKg: 6000,
    driverId: drv2._id,
    currentLocation: { lat: 17.425, lng: 78.492, label: 'Secunderabad Fleet Bay', isSimulated: true },
    status: 'AVAILABLE',
    fuelLevelPct: 88,
    terrainCapabilities: ['Urban', 'Highway'],
  });

  await Vehicle.create({
    registrationNumber: 'TS09EM1009',
    type: 'Boat',
    capacityKg: 2500,
    currentLocation: { lat: 17.415, lng: 78.475, label: 'Hussain Sagar Rescue Dock', isSimulated: true },
    status: 'AVAILABLE',
    fuelLevelPct: 91,
    terrainCapabilities: ['Deep_Flood', 'River'],
  });

  drv1.vehicleId = veh1._id;
  await drv1.save();
  drv2.vehicleId = veh2._id;
  await drv2.save();

  // 5. Initial Active Emergency (Hyderabad Musi Basin Flood)
  const emergency = await Emergency.create({
    incidentCode: 'INC-2026-4102',
    title: 'Musi River Basin Flash Flood',
    category: 'Flood',
    description:
      'Severe monsoon overflow along Musi River corridor affecting low-lying residential colonies near Chaderghat and Malakpet.',
    location: {
      lat: 17.3713,
      lng: 78.4912,
      address: 'Chaderghat Low-Lying Sector',
      district: 'Hyderabad',
      state: 'Telangana',
    },
    affectedPopulation: 2400,
    severity: 'CRITICAL',
    priorityScore: 95,
    status: 'REPORTED',
    requiredResources: [
      { itemType: 'Drinking Water', unit: 'liters', requiredQty: 6000, allocatedQty: 0, fulfilledQty: 0 },
      { itemType: 'Food Packets', unit: 'packs', requiredQty: 4000, allocatedQty: 0, fulfilledQty: 0 },
      { itemType: 'Medical Kits', unit: 'kits', requiredQty: 300, allocatedQty: 0, fulfilledQty: 0 },
      { itemType: 'Blankets', unit: 'units', requiredQty: 1000, allocatedQty: 0, fulfilledQty: 0 },
    ],
    reportedBy: coordinator._id,
  });

  await HazardZone.create({
    name: 'Musi River Overflow Zone',
    hazardType: 'Flash Flood',
    severity: 'CRITICAL',
    center: { lat: 17.372, lng: 78.489 },
    radiusKm: 2.2,
    emergencyId: emergency._id,
  });

  await Roadblock.create({
    roadName: 'Nayapul Bridge Approach Road',
    description: 'Waterlogging 1.4m deep — impassable for wheeled trucks',
    location: { lat: 17.3685, lng: 78.4748 },
    radiusKm: 0.8,
    severity: 'IMPASSABLE',
    verificationStatus: 'CONFIRMED',
    reportedBy: superAdmin._id,
    emergencyId: emergency._id,
  });

  await Notification.create({
    targetRole: 'coordinator',
    type: 'EMERGENCY',
    severity: 'CRITICAL',
    title: 'CRITICAL Flood Alert: INC-2026-4102',
    message: 'Musi River Basin Flash Flood affecting 2,400 residents. Launch 7-Agent AI Analysis to generate relief orders.',
    relatedId: emergency._id.toString(),
  });

  await WeatherRecord.create({
    location: { lat: 17.385, lng: 78.4867, name: 'Hyderabad' },
    emergencyId: emergency._id,
    temperatureC: 26.4,
    humidityPct: 89,
    windSpeedKmh: 48,
    rainfallMmHr: 68.5,
    condition: 'Heavy Monsoon Downpour (Simulated)',
    riskLevel: 'SEVERE',
    source: 'Simulated',
  });

  logger.info('Seed completed successfully');
}

// Allow running directly via `npm run seed`
if (require.main === module) {
  import('../config/database').then(async ({ connectDatabase, disconnectDatabase }) => {
    await connectDatabase();
    await seedDatabaseIfEmpty();
    await disconnectDatabase();
    process.exit(0);
  });
}
