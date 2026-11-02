import { TripStatus } from '@ambulane/shared';
import { prisma } from '../config/prisma';

export interface CreateTripDto {
  startLatitude: number;
  startLongitude: number;
  startAddress?: string;
  destinationLatitude: number;
  destinationLongitude: number;
  destinationName: string;
  destinationAddress?: string;
  routePolyline: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
}

export class TripService {
  public static async createTrip(driverId: string, data: CreateTripDto) {
    // Find or create ambulance assigned to this driver
    let ambulance = await prisma.ambulance.findFirst({
      where: { driverId }
    });

    if (!ambulance) {
      ambulance = await prisma.ambulance.create({
        data: {
          driverId,
          vehicleNumber: `AMB-${Math.floor(100 + Math.random() * 900)}-EMERGENCY`,
          status: 'AVAILABLE'
        }
      });
    }

    // Clean up any older active or planned trips for this driver
    await prisma.trip.updateMany({
      where: {
        driverId,
        status: { in: [TripStatus.PLANNED, TripStatus.EN_ROUTE_TO_HOSPITAL] }
      },
      data: {
        status: TripStatus.COMPLETED,
        completedAt: new Date()
      }
    });

    const trip = await prisma.trip.create({
      data: {
        driverId,
        ambulanceId: ambulance.id,
        startLatitude: data.startLatitude,
        startLongitude: data.startLongitude,
        startAddress: data.startAddress || 'Origin Location',
        destinationLatitude: data.destinationLatitude,
        destinationLongitude: data.destinationLongitude,
        destinationName: data.destinationName,
        destinationAddress: data.destinationAddress || '',
        routePolyline: JSON.stringify(data.routePolyline),
        distanceMeters: data.distanceMeters,
        durationSeconds: data.durationSeconds,
        status: TripStatus.PLANNED
      },
      include: {
        ambulance: true,
        driver: {
          select: { id: true, name: true, email: true, role: true }
        }
      }
    });

    return {
      ...trip,
      routePolyline: JSON.parse(trip.routePolyline) as [number, number][]
    };
  }

  public static async startTrip(tripId: string, driverId: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: { ambulance: true }
    });

    if (!trip) throw new Error('Trip not found.');
    if (trip.driverId !== driverId) throw new Error('Unauthorized: You are not the assigned driver for this trip.');
    if (trip.status === TripStatus.COMPLETED) throw new Error('Trip is already completed.');

    const updated = await prisma.trip.update({
      where: { id: tripId },
      data: {
        status: TripStatus.EN_ROUTE_TO_HOSPITAL,
        startedAt: trip.startedAt || new Date()
      },
      include: {
        ambulance: true,
        driver: { select: { id: true, name: true, email: true, role: true } }
      }
    });

    await prisma.ambulance.update({
      where: { id: trip.ambulanceId },
      data: { status: 'ON_TRIP' }
    });

    return {
      ...updated,
      routePolyline: JSON.parse(updated.routePolyline) as [number, number][]
    };
  }

  public static async completeTrip(tripId: string, driverId: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: { ambulance: true }
    });

    if (!trip) throw new Error('Trip not found.');
    if (trip.driverId !== driverId) throw new Error('Unauthorized: You are not the assigned driver for this trip.');

    const completed = await prisma.trip.update({
      where: { id: tripId },
      data: {
        status: TripStatus.COMPLETED,
        completedAt: new Date()
      },
      include: {
        ambulance: true,
        driver: { select: { id: true, name: true, email: true, role: true } }
      }
    });

    // Deactivate all active alerts for this trip
    await prisma.emergencyAlert.updateMany({
      where: {
        tripId,
        status: 'ACTIVE'
      },
      data: {
        status: 'EXPIRED',
        deactivatedAt: new Date()
      }
    });

    await prisma.ambulance.update({
      where: { id: trip.ambulanceId },
      data: { status: 'AVAILABLE' }
    });

    return {
      ...completed,
      routePolyline: JSON.parse(completed.routePolyline) as [number, number][]
    };
  }

  public static async cancelTrip(tripId: string, driverId: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId }
    });

    if (!trip) throw new Error('Trip not found.');
    if (trip.driverId !== driverId) throw new Error('Unauthorized.');

    await prisma.emergencyAlert.updateMany({
      where: { tripId, status: 'ACTIVE' },
      data: { status: 'DEACTIVATED', deactivatedAt: new Date() }
    });

    await prisma.ambulance.update({
      where: { id: trip.ambulanceId },
      data: { status: 'AVAILABLE' }
    });

    return prisma.trip.update({
      where: { id: tripId },
      data: { status: TripStatus.CANCELLED }
    });
  }

  public static async getActiveTrip(driverId?: string) {
    const whereClause: any = {
      status: {
        in: [TripStatus.EN_ROUTE_TO_HOSPITAL, TripStatus.PLANNED]
      }
    };
    if (driverId) {
      whereClause.driverId = driverId;
    }

    const trip = await prisma.trip.findFirst({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        ambulance: true,
        alerts: {
          where: { status: 'ACTIVE' },
          orderBy: { activatedAt: 'desc' },
          take: 1
        },
        driver: {
          select: { id: true, name: true, email: true, role: true }
        }
      }
    });

    if (!trip) return null;

    return {
      ...trip,
      routePolyline: JSON.parse(trip.routePolyline) as [number, number][]
    };
  }

  public static async getTripById(tripId: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        ambulance: true,
        alerts: true,
        driver: { select: { id: true, name: true, email: true, role: true } }
      }
    });

    if (!trip) return null;

    return {
      ...trip,
      routePolyline: JSON.parse(trip.routePolyline) as [number, number][]
    };
  }

  public static async getTripHistory(driverId?: string) {
    const whereClause = driverId ? { driverId } : {};
    const trips = await prisma.trip.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        ambulance: true,
        alerts: true,
        driver: { select: { id: true, name: true, email: true, role: true } }
      }
    });

    return trips.map((t) => ({
      ...t,
      routePolyline: JSON.parse(t.routePolyline) as [number, number][]
    }));
  }

  public static async getActiveCorridorPoint() {
    const activeTrip = await prisma.trip.findFirst({
      where: {
        status: { in: [TripStatus.EN_ROUTE_TO_HOSPITAL, TripStatus.PLANNED] }
      },
      include: {
        ambulance: true,
        alerts: {
          where: { status: 'ACTIVE' },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!activeTrip) return null;

    const polyline: [number, number][] = JSON.parse(activeTrip.routePolyline);
    const activeAlert = activeTrip.alerts[0];
    const ambLat = activeAlert?.currentLatitude ?? activeTrip.startLatitude;
    const ambLon = activeAlert?.currentLongitude ?? activeTrip.startLongitude;

    // Pick point along polyline ~200m ahead
    let targetPoint: [number, number] = polyline[0];
    if (polyline.length >= 2) {
      const idx = Math.min(polyline.length - 1, Math.max(1, Math.floor(polyline.length * 0.25)));
      targetPoint = polyline[idx];
    }

    return {
      tripId: activeTrip.id,
      ambulanceLocation: { latitude: ambLat, longitude: ambLon },
      recommendedUserLocation: { latitude: targetPoint[0], longitude: targetPoint[1] },
      isEmergencyActive: !!activeAlert,
      destinationName: activeTrip.destinationName
    };
  }
}
