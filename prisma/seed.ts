import {
  UserRole,
  GrowthStage,
  InventoryType,
  TaskPriority,
  TaskStatus,
  NotificationType,
  LivestockSpecies,
  LivestockStatus,
  LivestockHealth,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clean up existing data
  await prisma.activityLog.deleteMany();
  await prisma.weatherLog.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.harvestLog.deleteMany();
  await prisma.pestReport.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.cropCycle.deleteMany();
  await prisma.inventoryLog.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.organizationInvitation.deleteMany();
  await prisma.livestockRecord.deleteMany();
  await prisma.livestock.deleteMany();
  await prisma.field.deleteMany();
  await prisma.farm.deleteMany();
  await prisma.crop.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  console.log('🗑️  Cleaned existing data');

  // Create organizations
  const org1 = await prisma.organization.create({
    data: {
      name: 'Green Plateau Farms',
      slug: 'green-plateau',
      plan: 'pro',
      status: 'active',
      maxUsers: 10,
      maxFarms: 5,
      features: {
        analytics: true,
        apiAccess: false,
        multiUser: true
      }
    }
  });

  const org2 = await prisma.organization.create({
    data: {
      name: 'Niger Delta Agro Co-op',
      slug: 'niger-delta-agro',
      plan: 'enterprise',
      status: 'active',
      maxUsers: 50,
      maxFarms: 20,
      features: {
        analytics: true,
        apiAccess: true,
        multiUser: true
      }
    }
  });

  // Hash password
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create users for org1
  const admin1 = await prisma.user.create({
    data: {
      email: 'admin@greenplateau.ng',
      password: hashedPassword,
      name: 'Chidi Okafor',
      role: UserRole.ADMIN,
      organizationId: org1.id,
      emailVerified: new Date()
    }
  });

  const manager1 = await prisma.user.create({
    data: {
      email: 'amina@greenplateau.ng',
      password: hashedPassword,
      name: 'Amina Bello',
      role: UserRole.FARM_MANAGER,
      organizationId: org1.id,
      emailVerified: new Date()
    }
  });

  const staff1 = await prisma.user.create({
    data: {
      email: 'ibrahim@greenplateau.ng',
      password: hashedPassword,
      name: 'Ibrahim Musa',
      role: UserRole.STAFF,
      organizationId: org1.id,
      emailVerified: new Date()
    }
  });

  await prisma.user.create({
    data: {
      email: 'fatima@greenplateau.ng',
      password: hashedPassword,
      name: 'Fatima Yusuf',
      role: UserRole.VIEWER,
      organizationId: org1.id,
      emailVerified: new Date()
    }
  });

  // Create users for org2
  const admin2 = await prisma.user.create({
    data: {
      email: 'admin@nigerdelta.ng',
      password: hashedPassword,
      name: 'Ngozi Okonkwo',
      role: UserRole.ADMIN,
      organizationId: org2.id,
      emailVerified: new Date()
    }
  });

  console.log('👥 Created users');

  // Create crops
  const maizeCrop = await prisma.crop.create({
    data: {
      name: 'Maize',
      variety: 'SAMMAZ 52',
      category: 'Cereal',
      description: 'High-yield open-pollinated maize for Kaduna savanna',
      organizationId: org1.id
    }
  });

  const riceCrop = await prisma.crop.create({
    data: {
      name: 'Rice',
      variety: 'FARO 44',
      category: 'Cereal',
      description: 'Irrigated rice variety for Nigerian floodplains',
      organizationId: org1.id
    }
  });

  const cassavaCrop = await prisma.crop.create({
    data: {
      name: 'Cassava',
      variety: 'TMS 30572',
      category: 'Root crop',
      description: 'Popular cassava cultivar for garri and starch',
      organizationId: org1.id
    }
  });

  console.log('🌽 Created crops');

  // Create farms
  const farm1 = await prisma.farm.create({
    data: {
      name: 'Green Plateau Main Farm',
      description: 'Primary maize and rice operation in northern Nigeria',
      region: 'Kaduna State',
      address: 'Km 12, Kaduna-Zaria Road, Kaduna',
      gpsCoordinates: { lat: 10.5105, lng: 7.4165 },
      totalArea: 60,
      areaUnit: 'hectares',
      soilType: 'Loam',
      irrigationType: 'drip',
      status: 'active',
      organizationId: org1.id,
      ownerId: admin1.id
    }
  });

  const farm2 = await prisma.farm.create({
    data: {
      name: 'Benue Yam Estate',
      description: 'Root-crop farm specializing in yam and cassava',
      region: 'Benue State',
      address: 'Makurdi Agricultural Zone, Benue',
      gpsCoordinates: { lat: 7.7337, lng: 8.5214 },
      totalArea: 32,
      areaUnit: 'hectares',
      soilType: 'Sandy Loam',
      irrigationType: 'sprinkler',
      status: 'active',
      organizationId: org1.id,
      ownerId: admin1.id
    }
  });

  console.log('🚜 Created farms');

  const cattleHerd = await prisma.livestock.create({
    data: {
      label: 'North pasture cattle',
      species: LivestockSpecies.CATTLE,
      breed: 'White Fulani',
      tagId: 'GP-C-001',
      headCount: 24,
      sex: 'mixed',
      status: LivestockStatus.ACTIVE,
      healthStatus: LivestockHealth.HEALTHY,
      penLocation: 'North paddock',
      weightKg: 420,
      farmId: farm1.id,
      organizationId: org1.id,
      notes: 'Rotational grazing schedule — weekly health checks',
    },
  });

  const poultryFlock = await prisma.livestock.create({
    data: {
      label: 'Layer house A',
      species: LivestockSpecies.POULTRY,
      breed: 'Isa Brown',
      headCount: 180,
      status: LivestockStatus.ACTIVE,
      healthStatus: LivestockHealth.MONITORING,
      penLocation: 'Coop 2',
      farmId: farm1.id,
      organizationId: org1.id,
      notes: 'Egg production batch — monitor feed conversion',
    },
  });

  await prisma.livestock.create({
    data: {
      label: 'Goat breeding unit',
      species: LivestockSpecies.GOATS,
      breed: 'West African Dwarf',
      headCount: 12,
      status: LivestockStatus.ACTIVE,
      healthStatus: LivestockHealth.HEALTHY,
      penLocation: 'East enclosure',
      farmId: farm2.id,
      organizationId: org1.id,
    },
  });

  await prisma.livestockRecord.createMany({
    data: [
      {
        livestockId: cattleHerd.id,
        type: 'vaccination',
        title: 'Annual FMD vaccination',
        notes: 'Batch completed without adverse reactions',
        recordedAt: new Date('2026-01-10'),
      },
      {
        livestockId: poultryFlock.id,
        type: 'health_check',
        title: 'Weekly flock inspection',
        notes: '2 birds isolated for observation',
        recordedAt: new Date('2026-02-28'),
      },
    ],
  });

  console.log('🐄 Created livestock');

  // Create fields
  const field1 = await prisma.field.create({
    data: {
      name: 'North Plot A',
      area: 16,
      areaUnit: 'hectares',
      soilType: 'Loam',
      irrigationStatus: true,
      status: 'planted',
      farmId: farm1.id
    }
  });

  const field2 = await prisma.field.create({
    data: {
      name: 'South Plot B',
      area: 14,
      areaUnit: 'hectares',
      soilType: 'Loam',
      irrigationStatus: true,
      status: 'planted',
      farmId: farm1.id
    }
  });

  const field3 = await prisma.field.create({
    data: {
      name: 'East Plot C',
      area: 10,
      areaUnit: 'hectares',
      soilType: 'Silty Clay',
      irrigationStatus: false,
      status: 'fallow',
      farmId: farm1.id
    }
  });

  const field4 = await prisma.field.create({
    data: {
      name: 'Cassava Plot',
      area: 12,
      areaUnit: 'hectares',
      soilType: 'Sandy Loam',
      irrigationStatus: true,
      status: 'planted',
      farmId: farm2.id
    }
  });

  console.log('📍 Created fields');

  // Create crop cycles
  const maizeCycle = await prisma.cropCycle.create({
    data: {
      name: '2026 Rainy Season Maize',
      cropId: maizeCrop.id,
      fieldId: field1.id,
      plantingDate: new Date('2024-03-15'),
      expectedHarvestDate: new Date('2024-07-20'),
      growthStage: GrowthStage.VEGETATIVE,
      estimatedYield: 180,
      yieldUnit: 'tons',
      status: 'active',
      notes: 'Excellent germination rate this season'
    }
  });

  const riceCycle = await prisma.cropCycle.create({
    data: {
      name: '2026 Irrigated Rice',
      cropId: riceCrop.id,
      fieldId: field2.id,
      plantingDate: new Date('2023-11-10'),
      expectedHarvestDate: new Date('2024-06-15'),
      growthStage: GrowthStage.MATURING,
      estimatedYield: 95,
      yieldUnit: 'tons',
      status: 'active',
      notes: 'Monitoring for blast and stem borers'
    }
  });

  const cassavaCycle = await prisma.cropCycle.create({
    data: {
      name: '2026 Cassava Harvest',
      cropId: cassavaCrop.id,
      fieldId: field4.id,
      plantingDate: new Date('2024-02-20'),
      expectedHarvestDate: new Date('2024-06-01'),
      growthStage: GrowthStage.HARVEST_READY,
      estimatedYield: 120,
      yieldUnit: 'tons',
      status: 'active',
      notes: 'Ready for harvest, scheduling equipment'
    }
  });

  console.log('🌱 Created crop cycles');

  // Create activities
  await prisma.activity.create({
    data: {
      type: 'fertilizing',
      title: 'NPK Application - North Plot A',
      description: 'Apply 50kg/ha of nitrogen fertilizer',
      scheduledDate: new Date('2024-05-10'),
      completedDate: new Date('2024-05-10'),
      status: 'completed',
      data: { fertilizerType: 'Urea', amount: 2000, unit: 'kg' },
      fieldId: field1.id,
      cropCycleId: maizeCycle.id,
      assignedToId: staff1.id,
      createdById: manager1.id
    }
  });

  await prisma.activity.create({
    data: {
      type: 'irrigation',
      title: 'Irrigation Check - South Plot B',
      description: 'Check and adjust drip irrigation system',
      scheduledDate: new Date('2024-05-12'),
      status: 'pending',
      fieldId: field2.id,
      cropCycleId: riceCycle.id,
      assignedToId: staff1.id,
      createdById: manager1.id
    }
  });

  await prisma.activity.create({
    data: {
      type: 'pest_control',
      title: 'Fall Armyworm Control',
      description: 'Scout and treat fall armyworm on rice plot',
      scheduledDate: new Date('2024-05-15'),
      status: 'pending',
      data: { pesticide: 'Propiconazole', amount: 5, unit: 'liters' },
      fieldId: field2.id,
      cropCycleId: riceCycle.id,
      assignedToId: staff1.id,
      createdById: manager1.id
    }
  });

  console.log('📋 Created activities');

  // Create inventory items
  const inventory1 = await prisma.inventory.create({
    data: {
      name: 'Urea Fertilizer',
      type: InventoryType.FERTILIZER,
      category: 'Nitrogen',
      quantity: 5000,
      unit: 'kg',
      minQuantity: 1000,
      maxQuantity: 10000,
      unitPrice: 0.50,
      totalValue: 2500,
      supplier: 'Notore Chemical Industries',
      storageLocation: 'Warehouse A',
      farmId: farm1.id
    }
  });

  const inventory2 = await prisma.inventory.create({
    data: {
      name: 'Maize Seeds (SAMMAZ 52)',
      type: InventoryType.SEED,
      category: 'Hybrid Seeds',
      quantity: 200,
      unit: 'kg',
      minQuantity: 50,
      maxQuantity: 500,
      unitPrice: 8.00,
      totalValue: 1600,
      supplier: 'Premier Seed Nigeria',
      expiryDate: new Date('2025-03-01'),
      storageLocation: 'Cold Storage',
      farmId: farm1.id
    }
  });

  const inventory3 = await prisma.inventory.create({
    data: {
      name: 'Herbicide - Paraquat',
      type: InventoryType.HERBICIDE,
      category: 'Weed Control',
      quantity: 25,
      unit: 'liters',
      minQuantity: 10,
      maxQuantity: 100,
      unitPrice: 15.00,
      totalValue: 375,
      supplier: 'CropLife Nigeria Distributor',
      expiryDate: new Date('2025-12-01'),
      storageLocation: 'Chemical Storage',
      farmId: farm1.id
    }
  });

  const inventory4 = await prisma.inventory.create({
    data: {
      name: 'Diesel Fuel',
      type: InventoryType.FUEL,
      category: 'Fuel',
      quantity: 2000,
      unit: 'liters',
      minQuantity: 500,
      maxQuantity: 5000,
      unitPrice: 1.20,
      totalValue: 2400,
      supplier: 'NNPC Retail Partner',
      storageLocation: 'Fuel Tank',
      farmId: farm1.id
    }
  });

  console.log('📦 Created inventory items');

  // Create equipment
  await prisma.equipment.create({
    data: {
      name: 'Massey Ferguson 375',
      type: 'Tractor',
      model: 'MF 375',
      serialNumber: 'MF375-NG-2022-001',
      purchaseDate: new Date('2022-03-15'),
      purchasePrice: 18_500_000,
      status: 'available',
      condition: 'good',
      lastMaintenance: new Date('2024-04-01'),
      nextMaintenance: new Date('2024-07-01'),
      farmId: farm1.id
    }
  });

  await prisma.equipment.create({
    data: {
      name: 'Solar Drip Irrigation Kit',
      type: 'Irrigator',
      model: 'Netafim DripNet',
      serialNumber: 'NET-NG-2021-042',
      purchaseDate: new Date('2021-06-20'),
      purchasePrice: 4_200_000,
      status: 'in_use',
      condition: 'good',
      lastMaintenance: new Date('2024-03-15'),
      nextMaintenance: new Date('2024-09-15'),
      farmId: farm1.id
    }
  });

  await prisma.equipment.create({
    data: {
      name: 'Cassava Harvester',
      type: 'Harvester',
      model: 'IITA Mechanical Unit',
      serialNumber: 'IITA-CH-2023-008',
      purchaseDate: new Date('2023-01-10'),
      purchasePrice: 12_000_000,
      status: 'maintenance',
      condition: 'good',
      lastMaintenance: new Date('2024-05-01'),
      nextMaintenance: new Date('2024-05-20'),
      farmId: farm2.id
    }
  });

  console.log('🚜 Created equipment');

  // Create tasks
  await prisma.task.create({
    data: {
      title: 'Inspect irrigation system',
      description: 'Check all irrigation lines for leaks and proper pressure',
      priority: TaskPriority.HIGH,
      status: TaskStatus.IN_PROGRESS,
      dueDate: new Date('2024-05-12'),
      type: 'maintenance',
      farmId: farm1.id,
      fieldId: field1.id,
      assignedToId: staff1.id,
      createdById: manager1.id
    }
  });

  await prisma.task.create({
    data: {
      title: 'Schedule cassava harvest',
      description: 'Coordinate with harvesting team and equipment',
      priority: TaskPriority.URGENT,
      status: TaskStatus.PENDING,
      dueDate: new Date('2024-05-18'),
      type: 'harvesting',
      farmId: farm2.id,
      fieldId: field4.id,
      assignedToId: manager1.id,
      createdById: admin1.id
    }
  });

  await prisma.task.create({
    data: {
      title: 'Order fertilizer supply',
      description: 'Place order for additional urea fertilizer before stock runs low',
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.PENDING,
      dueDate: new Date('2024-05-20'),
      type: 'procurement',
      assignedToId: manager1.id,
      createdById: admin1.id
    }
  });

  console.log('✅ Created tasks');

  // Create notifications
  await prisma.notification.create({
    data: {
      title: 'Low Inventory Alert',
      message: 'Urea Fertilizer stock is below minimum threshold (1000kg). Current stock: 5000kg',
      type: NotificationType.INVENTORY,
      priority: 'high',
      userId: admin1.id,
      actionUrl: '/inventory',
      metadata: { inventoryId: inventory1.id, currentStock: 5000, minStock: 1000 }
    }
  });

  await prisma.notification.create({
    data: {
      title: 'Harvest Reminder',
      message: 'Cassava harvest is due in 2 weeks. Please schedule equipment and labour.',
      type: NotificationType.HARVEST,
      priority: 'normal',
      userId: manager1.id,
      actionUrl: '/crops',
      metadata: { cropCycleId: cassavaCycle.id, harvestDate: '2024-06-01' }
    }
  });

  await prisma.notification.create({
    data: {
      title: 'Equipment Maintenance Due',
      message: 'Cassava harvester maintenance is scheduled for May 20, 2024.',
      type: NotificationType.SYSTEM,
      priority: 'normal',
      userId: manager1.id,
      actionUrl: '/equipment',
      metadata: { equipmentType: 'maintenance' }
    }
  });

  console.log('🔔 Created notifications');

  // Create subscriptions
  await prisma.subscription.create({
    data: {
      plan: 'pro',
      status: 'active',
      currentPeriodStart: new Date('2024-05-01'),
      currentPeriodEnd: new Date('2024-06-01'),
      amount: 49000,
      currency: 'NGN',
      paymentMethod: 'card',
      userId: admin1.id,
      organizationId: org1.id
    }
  });

  await prisma.subscription.create({
    data: {
      plan: 'enterprise',
      status: 'active',
      currentPeriodStart: new Date('2024-05-01'),
      currentPeriodEnd: new Date('2024-06-01'),
      amount: 199000,
      currency: 'NGN',
      paymentMethod: 'bank_transfer',
      userId: admin2.id,
      organizationId: org2.id
    }
  });

  console.log('💳 Created subscriptions');

  // Create weather logs
  await prisma.weatherLog.create({
    data: {
      farmId: farm1.id,
      temperature: 28.5,
      humidity: 65,
      rainfall: 0,
      windSpeed: 12.5,
      conditions: 'sunny'
    }
  });

  await prisma.weatherLog.create({
    data: {
      farmId: farm2.id,
      temperature: 27.8,
      humidity: 68,
      rainfall: 2.5,
      windSpeed: 8.2,
      conditions: 'partly cloudy'
    }
  });

  console.log('🌤️  Created weather logs');

  // Create a pest report
  await prisma.pestReport.create({
    data: {
      pestType: 'disease',
      name: 'Fall Armyworm',
      severity: 'medium',
      description: 'Fall armyworm larvae detected on South Plot B rice',
      affectedArea: 2,
      cropCycleId: riceCycle.id,
      reportedById: staff1.id,
      status: 'open',
      treatment: 'Scheduled pesticide application'
    }
  });

  console.log('🐛 Created pest reports');

  console.log('✅ Database seeding completed successfully!');
  console.log('');
  console.log('📊 Summary:');
  console.log(`   Organizations: 3`);
  console.log(`   Users: 5`);
  console.log(`   Farms: 2`);
  console.log(`   Fields: 4`);
  console.log(`   Crops: 4`);
  console.log(`   Livestock: 3`);
  console.log(`   Crop Cycles: 3`);
  console.log(`   Activities: 3`);
  console.log(`   Inventory Items: 4`);
  console.log(`   Equipment: 3`);
  console.log(`   Tasks: 3`);
  console.log(`   Notifications: 3`);
  console.log('');
  console.log('🔑 Demo Credentials:');
  console.log('   Email: admin@greenplateau.ng / Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });