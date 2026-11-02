import axios from 'axios';
import { RouteCalculationResult } from '@ambulane/shared';
import { config } from '../config/env';
import { haversineDistance } from '../utils/geospatial';
import { logger } from '../utils/logger';

// In-memory cache for recent route calculations
const routeCache = new Map<string, RouteCalculationResult>();

export class RoutingService {
  /**
   * Calculates a driving route between two points using OSRM, with automatic fallback
   */
  public static async calculateRoute(
    startLat: number,
    startLon: number,
    destLat: number,
    destLon: number
  ): Promise<RouteCalculationResult> {
    const cacheKey = `${startLat.toFixed(4)},${startLon.toFixed(4)}_${destLat.toFixed(4)},${destLon.toFixed(4)}`;
    if (routeCache.has(cacheKey)) {
      return routeCache.get(cacheKey)!;
    }

    try {
      // OSRM expects: /route/v1/driving/{lon1},{lat1};{lon2},{lat2}?overview=full&geometries=geojson&steps=true
      const url = `${config.osrmRoutingUrl}/route/v1/driving/${startLon},${startLat};${destLon},${destLat}?overview=full&geometries=geojson&steps=true`;
      
      const response = await axios.get(url, {
        timeout: 4000,
        headers: { 'User-Agent': 'SmartAmbulancePlatform/1.0' }
      });

      if (response.data && response.data.routes && response.data.routes.length > 0) {
        const route = response.data.routes[0];
        // OSRM GeoJSON returns [lon, lat], convert to [lat, lon]
        const coordinates: [number, number][] = route.geometry.coordinates.map(
          (coord: [number, number]) => [coord[1], coord[0]]
        );

        const steps = route.legs?.[0]?.steps?.map((step: any) => ({
          instruction: step.maneuver?.instruction || step.name || 'Continue',
          distanceMeters: Math.round(step.distance || 0),
          durationSeconds: Math.round(step.duration || 0),
          name: step.name || ''
        })) || [];

        const result: RouteCalculationResult = {
          coordinates,
          distanceMeters: Math.round(route.distance),
          durationSeconds: Math.round(route.duration),
          summary: `${(route.distance / 1000).toFixed(1)} km, ~${Math.round(route.duration / 60)} mins`,
          steps,
          isFallback: false
        };

        routeCache.set(cacheKey, result);
        return result;
      }
    } catch (err: any) {
      logger.warn(`OSRM routing failed (${err.message}). Using interpolated road corridor fallback.`);
    }

    // Fallback: Generate interpolated path between start and dest
    const fallbackResult = this.generateFallbackRoute(startLat, startLon, destLat, destLon);
    routeCache.set(cacheKey, fallbackResult);
    return fallbackResult;
  }

  /**
   * Generates a realistic multi-point interpolated fallback route when external OSRM is offline
   */
  private static generateFallbackRoute(
    startLat: number,
    startLon: number,
    destLat: number,
    destLon: number
  ): RouteCalculationResult {
    const directDistance = haversineDistance(startLat, startLon, destLat, destLon);
    // Typical city road curvature factor is ~1.25x direct distance
    const roadDistance = Math.round(directDistance * 1.25);
    // Average speed ~45 km/h = 12.5 m/s
    const durationSeconds = Math.round(roadDistance / 12.5);

    // Generate ~15 smooth waypoints
    const pointsCount = 15;
    const coordinates: [number, number][] = [];

    for (let i = 0; i <= pointsCount; i++) {
      const frac = i / pointsCount;
      // Add slight realistic street curve deviation
      const curve = Math.sin(frac * Math.PI) * 0.0015;
      const lat = startLat + (destLat - startLat) * frac + curve * 0.5;
      const lon = startLon + (destLon - startLon) * frac - curve;
      coordinates.push([lat, lon]);
    }

    return {
      coordinates,
      distanceMeters: roadDistance,
      durationSeconds,
      summary: `${(roadDistance / 1000).toFixed(1)} km (Interpolated Fallback Route)`,
      steps: [
        { instruction: 'Head toward emergency destination', distanceMeters: roadDistance, durationSeconds, name: 'Main Road' }
      ],
      isFallback: true
    };
  }
}
