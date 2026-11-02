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

  // 2. Seed Normal Road Users (Positioned along New Delhi AIIMS Emergency Corridor)
  const user1 = await prisma.user.create({
    data: {
      name: 'Sarah Connor (Commuter - Sri Aurobindo Marg)',
      email: 'sarah@road.org',
      passwordHash,
      role: 'NORMAL_USER',
      location: {
        create: {
          latitude: 28.5840,
          longitude: 77.2118 // Directly along New Delhi corridor ~250m ahead
        }
      }
    }
  });

  const user2 = await prisma.user.create({
    data: {
      name: 'Marcus Vance (Delivery Driver - Green Park)',
      email: 'marcus@road.org',
      passwordHash,
      role: 'NORMAL_USER',
      location: {
        create: {
          latitude: 28.5790,
          longitude: 77.2105 // Along corridor ~700m ahead
        }
      }
    }
  });

  const user3 = await prisma.user.create({
    data: {
      name: 'Elena Rostova (Off-Route User - Lodhi Colony)',
      email: 'elena@road.org',
      passwordHash,
      role: 'NORMAL_USER',
      location: {
        create: {
          latitude: 28.5870,
          longitude: 77.2250 // Off corridor ~1.2km away
        }
      }
    }
  });

  // 3. Seed Major Indian Emergency Hospitals
  const hospitals = [
    {
      name: 'AIIMS Apex Trauma Centre',
      address: 'Ansari Nagar East, Ring Road, New Delhi, Delhi 110029',
      latitude: 28.5672,
      longitude: 77.2096,
      emergencyPhone: '+91 11 2658 8500',
      availableBeds: 45
    },
    {
      name: 'Safdarjung Hospital Emergency Trauma Centre',
      address: 'Ring Road, Opposite AIIMS, New Delhi, Delhi 110029',
      latitude: 28.5701,
      longitude: 77.2078,
      emergencyPhone: '+91 11 2616 5060',
      availableBeds: 32
    },
    {
      name: 'Manipal Hospital Comprehensive Trauma Wing',
      address: '98 HAL Old Airport Road, Kodihalli, Bengaluru, Karnataka 560017',
      latitude: 12.9592,
      longitude: 77.6534,
      emergencyPhone: '+91 80 2502 4444',
      availableBeds: 28
    },
    {
      name: 'Apollo Hospital Bannerghatta',
      address: '154/11 Opp IIM-B, Bannerghatta Main Rd, Bengaluru, Karnataka 560076',
      latitude: 12.8938,
      longitude: 77.5979,
      emergencyPhone: '+91 80 2630 4050',
      availableBeds: 25
    },
    {
      name: 'Lilavati Hospital & Research Centre',
      address: 'A-791 Bandra Reclamation, Bandra West, Mumbai, Maharashtra 400050',
      latitude: 19.0515,
      longitude: 72.8295,
      emergencyPhone: '+91 22 2675 1000',
      availableBeds: 20
    },
    {
      name: 'KEM Hospital & Seth GS Medical College',
      address: 'Acharya Donde Marg, Parel, Mumbai, Maharashtra 400012',
      latitude: 19.0033,
      longitude: 72.8427,
      emergencyPhone: '+91 22 2410 7000',
      availableBeds: 38
    },
    {
      name: 'Apollo Health City Emergency Wing',
      address: 'Road No. 72, Film Nagar, Jubilee Hills, Hyderabad, Telangana 500033',
      latitude: 17.4265,
      longitude: 78.4138,
      emergencyPhone: '+91 40 2360 7777',
      availableBeds: 32
    },
    {
      name: 'Fortis Escorts Heart Institute Emergency',
      address: 'Okhla Road, Sukhdev Vihar, New Delhi, Delhi 110025',
      latitude: 28.5603,
      longitude: 77.2831,
      emergencyPhone: '+91 11 4713 5000',
      availableBeds: 18
    }
  ];

  for (const h of hospitals) {
    await prisma.hospital.create({ data: h });
  }

  // 4. Seed a Past Completed Trip along New Delhi AIIMS Corridor
  const samplePolyline: [number, number][] = [
    [28.5870, 77.2120],
    [28.5840, 77.2118],
    [28.5790, 77.2105],
    [28.5730, 77.2085],
    [28.5672, 77.2096]
  ];

  await prisma.trip.create({
    data: {
      ambulanceId: ambulance.id,
      driverId: driver.id,
      startLatitude: 28.5870,
      startLongitude: 77.2120,
      startAddress: 'Safdarjung / Jor Bagh, Sri Aurobindo Marg, New Delhi',
      destinationLatitude: 28.5672,
      destinationLongitude: 77.2096,
      destinationName: 'AIIMS Apex Trauma Centre',
      destinationAddress: 'Ansari Nagar East, Ring Road, New Delhi, Delhi 110029',
      routePolyline: JSON.stringify(samplePolyline),
      distanceMeters: 2850,
      durationSeconds: 360,
      status: 'COMPLETED',
      startedAt: new Date(Date.now() - 3600000 * 2),
      completedAt: new Date(Date.now() - 3600000 * 2 + 360000)
    }
  });

  console.log('✅ Database seeded successfully with Indian hospitals and emergency corridors!');
  console.log('🚑 Driver Account: driver@ambulance.org / password123');
  console.log('🚗 Road User 1: sarah@road.org / password123 (Sri Aurobindo Marg, 250m ahead)');
  console.log('🚗 Road User 2: marcus@road.org / password123 (Corridor at 700m)');
  console.log('🚗 Road User 3: elena@road.org / password123 (Lodhi Colony, off-corridor)');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
