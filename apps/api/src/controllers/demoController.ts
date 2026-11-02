import { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export const DEMO_SCENARIO = {
  ambulance: {
    vehicleNumber: 'AMB-911-RESCUE',
    driverName: 'Captain Alex Rivera (Emergency Paramedic)',
    startLocation: {
      latitude: 37.7749,
      longitude: -122.4194,
      name: 'Downtown Medical Center (5th Ave)'
    }
  },
  destinationHospital: {
    name: 'Metro General Emergency Hospital',
    address: '750 Harrison St, Central Metro',
    latitude: 37.7886,
    longitude: -122.4072,
    availableBeds: 22,
    emergencyPhone: '+1 (555) 911-0100'
  },
  simulatedRoute: [
    [37.7749, -122.4194],
    [37.7758, -122.4185],
    [37.7766, -122.4176],
    [37.7774, -122.4168], // Near Sarah (~250m)
    [37.7785, -122.4158],
    [37.7795, -122.4149],
    [37.7806, -122.4139], // Near Marcus (~650m)
    [37.7818, -122.4128],
    [37.7830, -122.4118],
    [37.7842, -122.4108],
    [37.7854, -122.4098],
    [37.7868, -122.4087],
    [37.7886, -122.4072]  // Arrives at Metro General Hospital
  ] as [number, number][],
  simulatedUsers: [
    {
      id: 'demo-user-1',
      name: 'Sarah Connor (Commuter Ahead - In Corridor)',
      role: 'NORMAL_USER',
      latitude: 37.7774,
      longitude: -122.4166, // ~25m from route, ~260m from start
      distanceFromStartMeters: 260,
      expectedToAlert: true,
      description: 'In path of approaching ambulance. Will receive high-priority alert.'
    },
    {
      id: 'demo-user-2',
      name: 'Marcus Vance (Delivery Van - Further Ahead)',
      role: 'NORMAL_USER',
      latitude: 37.7806,
      longitude: -122.4137, // ~20m from route, ~680m from start
      distanceFromStartMeters: 680,
      expectedToAlert: true,
      description: 'Further along corridor. Receives alert when ambulance reaches waypoint 6.'
    },
    {
      id: 'demo-user-3',
      name: 'Elena Rostova (Parallel Street - Off Route)',
      role: 'NORMAL_USER',
      latitude: 37.7745,
      longitude: -122.4230, // 200m away on another avenue
      distanceFromStartMeters: 300,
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
