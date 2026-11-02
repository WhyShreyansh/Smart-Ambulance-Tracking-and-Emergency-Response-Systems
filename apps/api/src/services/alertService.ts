import { AlertStatus, Coordinates, LaneClearanceGuidance } from '@ambulane/shared';
import { prisma } from '../config/prisma';
import { config } from '../config/env';
import { evaluateUserAlertEligibility } from '../utils/geospatial';

export interface EligibleUserAlertTarget {
  userId: string;
  distanceMeters: number;
  guidance: LaneClearanceGuidance;
  userLocation: Coordinates;
}

export class AlertService {
  /**
   * Activates an emergency alert with server-side deduplication and route-corridor targeting
   */
  public static async activateAlert(
    tripId: string,
    driverId: string,
    radiusMeters: number = config.alertRadiusMeters,
    currentLocation?: Coordinates
  ) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: { ambulance: true }
    });

    if (!trip) throw new Error('Trip not found.');
    if (trip.driverId !== driverId) throw new Error('Unauthorized.');

    // 1. Server-side deduplication check:
    // Check if an alert is already active for this trip created within the last 15 seconds (cooldown/deduplication)
    const existingActive = await prisma.emergencyAlert.findFirst({
      where: {
        tripId,
        status: AlertStatus.ACTIVE
      },
      include: {
        trip: {
          include: { ambulance: true }
        }
      },
      orderBy: { activatedAt: 'desc' }
    });

    if (existingActive) {
      // If active alert exists, check cooldown (e.g. within 15 seconds, return existing without error)
      const secondsSinceActivation =
        (Date.now() - existingActive.activatedAt.getTime()) / 1000;
      if (secondsSinceActivation < 10) {
        // Cooldown active, return existing active alert and recalculate current eligible targets
        const eligibleTargets = await this.calculateEligibleUsers(
          trip,
          currentLocation || {
            latitude: existingActive.currentLatitude || trip.startLatitude,
            longitude: existingActive.currentLongitude || trip.startLongitude
          },
          existingActive.radiusMeters
        );

        return {
          alert: existingActive,
          eligibleTargets,
          eligibleUserCount: eligibleTargets.length,
          wasDeduplicated: true
        };
      }
    }

    const ambLat = currentLocation?.latitude ?? trip.startLatitude;
    const ambLon = currentLocation?.longitude ?? trip.startLongitude;

    // 2. Create new active emergency alert record
    const alert = await prisma.emergencyAlert.create({
      data: {
        tripId,
        ambulanceId: trip.ambulanceId,
        status: AlertStatus.ACTIVE,
        radiusMeters: radiusMeters || config.alertRadiusMeters,
        currentLatitude: ambLat,
        currentLongitude: ambLon,
        activatedAt: new Date()
      },
      include: {
        trip: {
          include: { ambulance: true }
        }
      }
    });

    // 3. Calculate eligible road users in approach corridor
    const eligibleTargets = await this.calculateEligibleUsers(
      trip,
      { latitude: ambLat, longitude: ambLon },
      alert.radiusMeters
    );

    return {
      alert,
      eligibleTargets,
      eligibleUserCount: eligibleTargets.length,
      wasDeduplicated: false
    };
  }

  /**
   * Deactivates an active emergency alert
   */
  public static async deactivateAlert(tripId: string, driverId: string) {
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) throw new Error('Trip not found.');
    if (trip.driverId !== driverId) throw new Error('Unauthorized.');

    const result = await prisma.emergencyAlert.updateMany({
      where: {
        tripId,
        status: AlertStatus.ACTIVE
      },
      data: {
        status: AlertStatus.DEACTIVATED,
        deactivatedAt: new Date()
      }
    });

    return result;
  }

  /**
   * Calculates eligible users within the emergency corridor ahead of the ambulance
   */
  public static async calculateEligibleUsers(
    trip: any,
    ambulanceCoord: Coordinates,
    radiusMeters: number
  ): Promise<EligibleUserAlertTarget[]> {
    const routePolyline: [number, number][] = JSON.parse(trip.routePolyline);

    // Retrieve active normal users who have a registered location
    const usersWithLocation = await prisma.userLocation.findMany({
      include: {
        user: { select: { id: true, name: true, role: true } }
      }
    });

    const eligibleTargets: EligibleUserAlertTarget[] = [];

    for (const record of usersWithLocation) {
      if (record.user.role !== 'NORMAL_USER') continue;

      const userCoord: Coordinates = {
        latitude: record.latitude,
        longitude: record.longitude
      };

      const evaluation = evaluateUserAlertEligibility(
        ambulanceCoord,
        userCoord,
        routePolyline,
        {
          alertRadiusMeters: radiusMeters,
          corridorWidthMeters: config.alertCorridorWidthMeters,
          aheadBufferMeters: config.alertAheadBufferMeters,
          behindBufferMeters: config.alertBehindBufferMeters
        }
      );

      if (evaluation.isEligible && evaluation.isApproaching) {
        eligibleTargets.push({
          userId: record.userId,
          distanceMeters: evaluation.distanceMeters,
          guidance: evaluation.guidance,
          userLocation: userCoord
        });
      }
    }

    return eligibleTargets;
  }

  /**
   * Records user acknowledgement of an alert
   */
  public static async acknowledgeAlert(alertId: string, userId: string) {
    return prisma.alertAcknowledgement.upsert({
      where: {
        alertId_userId: { alertId, userId }
      },
      create: {
        alertId,
        userId,
        acknowledgedAt: new Date()
      },
      update: {
        acknowledgedAt: new Date()
      }
    });
  }

  public static async getActiveAlerts() {
    return prisma.emergencyAlert.findMany({
      where: { status: AlertStatus.ACTIVE },
      include: {
        trip: {
          include: { ambulance: true }
        }
      },
      orderBy: { activatedAt: 'desc' }
    });
  }

  public static async getAlertById(alertId: string) {
    return prisma.emergencyAlert.findUnique({
      where: { id: alertId },
      include: {
        trip: {
          include: { ambulance: true }
        },
        acknowledgements: true
      }
    });
  }
}
