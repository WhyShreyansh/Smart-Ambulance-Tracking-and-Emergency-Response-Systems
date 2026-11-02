import { prisma } from '../config/prisma';
import { AlertStatus, Coordinates } from '@ambulane/shared';
import { evaluateUserAlertEligibility } from '../utils/geospatial';
import { config } from '../config/env';

export class LocationService {
  public static async updateUserLocation(userId: string, latitude: number, longitude: number) {
    const record = await prisma.userLocation.upsert({
      where: { userId },
      create: { userId, latitude, longitude },
      update: { latitude, longitude, updatedAt: new Date() }
    });

    return record;
  }

  public static async getNearbyAlertsForLocation(latitude: number, longitude: number) {
    const activeAlerts = await prisma.emergencyAlert.findMany({
      where: { status: AlertStatus.ACTIVE },
      include: {
        trip: {
          include: { ambulance: true }
        }
      }
    });

    const userCoord: Coordinates = { latitude, longitude };
    const relevantAlerts = [];

    for (const alert of activeAlerts) {
      const ambCoord: Coordinates = {
        latitude: alert.currentLatitude ?? alert.trip.startLatitude,
        longitude: alert.currentLongitude ?? alert.trip.startLongitude
      };

      const polyline = JSON.parse(alert.trip.routePolyline);
      const evalResult = evaluateUserAlertEligibility(ambCoord, userCoord, polyline, {
        alertRadiusMeters: alert.radiusMeters || config.alertRadiusMeters,
        corridorWidthMeters: config.alertCorridorWidthMeters
      });

      if (evalResult.isEligible && evalResult.isApproaching) {
        relevantAlerts.push({
          alertId: alert.id,
          tripId: alert.tripId,
          vehicleNumber: alert.trip.ambulance.vehicleNumber,
          ambulanceLocation: ambCoord,
          distanceMeters: evalResult.distanceMeters,
          guidance: evalResult.guidance,
          destinationName: alert.trip.destinationName,
          activatedAt: alert.activatedAt.toISOString()
        });
      }
    }

    return relevantAlerts;
  }
}
