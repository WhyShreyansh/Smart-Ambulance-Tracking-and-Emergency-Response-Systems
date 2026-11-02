import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.alertAcknowledgement.deleteMany();
  await prisma.emergencyAlert.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.ambulance.deleteMany();
  await prisma.userLocation.deleteMany();
  await prisma.user.deleteMany();
  await prisma.hospital.deleteMany();

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  // 1. Seed Ambulance Driver
  const driver = await prisma.user.create({
    data: {
      name: 'Captain Alex Rivera (Emergency Paramedic)',
      email: 'driver@ambulance.org',
      passwordHash,
      role: 'AMBULANCE_DRIVER',
      ambulances: {
        create: {
          vehicleNumber: 'AMB-911-RESCUE',
          status: 'AVAILABLE'
        }
      }
    },
    include: {
      ambulances: true
    }
  });

  const ambulance = driver.ambulances[0];

  // 2. Seed Normal Road Users
  const user1 = await prisma.user.create({
    data: {
      name: 'Sarah Connor (Commuter)',
      email: 'sarah@road.org',
      passwordHash,
      role: 'NORMAL_USER',
      location: {
        create: {
          latitude: 37.7770,
          longitude: -122.4170 // Directly along route ~250m ahead
        }
      }
    }
  });

  const user2 = await prisma.user.create({
    data: {
      name: 'Marcus Vance (Delivery Driver)',
      email: 'marcus@road.org',
      passwordHash,
      role: 'NORMAL_USER',
      location: {
        create: {
          latitude: 37.7810,
          longitude: -122.4135 // Along route ~650m ahead
        }
      }
    }
  });

  const user3 = await prisma.user.create({
    data: {
      name: 'Elena Rostova (Off-Route User)',
      email: 'elena@road.org',
      passwordHash,
      role: 'NORMAL_USER',
      location: {
        create: {
          latitude: 37.7745,
          longitude: -122.4230 // On an adjacent street ~180m off the corridor
        }
      }
    }
  });

  // 3. Seed Hospitals
  const hospitals = [
    {
      name: 'Metro General Emergency Hospital',
      address: '750 Harrison St, Central Metro',
      latitude: 37.7886,
      longitude: -122.4072,
      emergencyPhone: '+1 (555) 911-0100',
      availableBeds: 22
    },
    {
      name: 'St. Jude Trauma & Surgical Center',
      address: '900 Pine St, Downtown',
      latitude: 37.7901,
      longitude: -122.4150,
      emergencyPhone: '+1 (555) 911-0200',
      availableBeds: 15
    },
    {
      name: 'Bayview Community Urgent Care',
      address: '1200 Mission Blvd, Bayview',
      latitude: 37.7651,
      longitude: -122.4201,
      emergencyPhone: '+1 (555) 911-0300',
      availableBeds: 8
    },
    {
      name: 'Sunset Memorial Emergency Wing',
      address: '450 Lincoln Way, Sunset District',
      latitude: 37.7648,
      longitude: -122.4662,
      emergencyPhone: '+1 (555) 911-0400',
      availableBeds: 12
    }
  ];

  for (const h of hospitals) {
    await prisma.hospital.create({ data: h });
  }

  // 4. Seed a Past Completed Trip for History Review
  const samplePolyline: [number, number][] = [
    [37.7749, -122.4194],
    [37.7770, -122.4170],
    [37.7800, -122.4140],
    [37.7850, -122.4100],
    [37.7886, -122.4072]
  ];

  await prisma.trip.create({
    data: {
      ambulanceId: ambulance.id,
      driverId: driver.id,
      startLatitude: 37.7749,
      startLongitude: -122.4194,
      startAddress: 'Downtown Central Station, 5th Ave',
      destinationLatitude: 37.7886,
      destinationLongitude: -122.4072,
      destinationName: 'Metro General Emergency Hospital',
      destinationAddress: '750 Harrison St, Central Metro',
      routePolyline: JSON.stringify(samplePolyline),
      distanceMeters: 2350,
      durationSeconds: 380,
      status: 'COMPLETED',
      startedAt: new Date(Date.now() - 3600000 * 2), // 2 hours ago
      completedAt: new Date(Date.now() - 3600000 * 2 + 380000)
    }
  });

  console.log('✅ Database seeded successfully!');
  console.log('🚑 Driver Account: driver@ambulance.org / password123');
  console.log('🚗 Road User 1: sarah@road.org / password123 (Corridor at 250m)');
  console.log('🚗 Road User 2: marcus@road.org / password123 (Corridor at 650m)');
  console.log('🚗 Road User 3: elena@road.org / password123 (Off-corridor test)');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
