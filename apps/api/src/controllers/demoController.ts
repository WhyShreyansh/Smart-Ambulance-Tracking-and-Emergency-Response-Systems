import { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export const DEMO_SCENARIO = {
  ambulance: {
    vehicleNumber: 'DL-01-AMB-108',
    driverName: 'Captain Alex Rivera (Emergency Paramedic)',
    startLocation: {
      latitude: 28.5870,
      longitude: 77.2120,
      name: 'Safdarjung / Jor Bagh, Sri Aurobindo Marg, New Delhi'
    }
  },
  destinationHospital: {
    name: 'AIIMS Apex Trauma Centre',
    address: 'Ansari Nagar East, Ring Road, New Delhi, Delhi 110029',
    latitude: 28.5672,
    longitude: 77.2096,
    availableBeds: 45,
    emergencyPhone: '+91 11 2658 8500'
  },
  simulatedRoute: [
    [28.5870, 77.2120],
    [28.5855, 77.2119],
    [28.5840, 77.2118], // Near Sarah (~250m)
    [28.5825, 77.2115],
    [28.5810, 77.2110],
    [28.5790, 77.2105], // Near Marcus (~700m)
    [28.5770, 77.2100],
    [28.5750, 77.2095],
    [28.5730, 77.2088],
    [28.5700, 77.2082],
    [28.5685, 77.2088],
    [28.5672, 77.2096]  // Arrives at AIIMS Apex Trauma Centre
  ] as [number, number][],
  simulatedUsers: [
    {
      id: 'demo-user-1',
      name: 'Sarah Connor (Commuter - Sri Aurobindo Marg)',
      role: 'NORMAL_USER',
      latitude: 28.5840,
      longitude: 77.2118,
      distanceFromStartMeters: 260,
      expectedToAlert: true,
      description: 'In direct path of approaching ambulance. Will receive high-priority alert.'
    },
    {
      id: 'demo-user-2',
      name: 'Marcus Vance (Delivery Van - Green Park)',
      role: 'NORMAL_USER',
      latitude: 28.5790,
      longitude: 77.2105,
      distanceFromStartMeters: 700,
      expectedToAlert: true,
      description: 'Further along corridor. Receives alert when ambulance reaches waypoint 5.'
    },
    {
      id: 'demo-user-3',
      name: 'Elena Rostova (Off Route - Lodhi Colony)',
      role: 'NORMAL_USER',
      latitude: 28.5870,
      longitude: 77.2250,
      distanceFromStartMeters: 1200,
      expectedToAlert: false,
      description: 'Off-corridor on parallel road. Verified to NOT receive false alerts.'
    }
  ]
};

export class DemoController {
  public static async getScenario(req: Request, res: Response): Promise<void> {
    res.status(200).json(DEMO_SCENARIO);
  }

  public static async resetDemoState(req: Request, res: Response): Promise<void> {
    try {
      // Ensure demo users exist with expected locations
      for (const simUser of DEMO_SCENARIO.simulatedUsers) {
        const user = await prisma.user.findFirst({
          where: { name: { contains: simUser.name.split(' ')[0] } }
        });

        if (user) {
          await prisma.userLocation.upsert({
            where: { userId: user.id },
            create: { userId: user.id, latitude: simUser.latitude, longitude: simUser.longitude },
            update: { latitude: simUser.latitude, longitude: simUser.longitude }
          });
        }
      }

      res.status(200).json({
        message: 'Demo state reset successfully. Simulated road users placed along corridor.',
        scenario: DEMO_SCENARIO
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to reset demo state.' });
    }
  }
}
