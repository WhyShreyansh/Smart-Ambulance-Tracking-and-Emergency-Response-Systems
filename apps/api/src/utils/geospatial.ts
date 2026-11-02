import { Coordinates, LaneClearanceGuidance } from '@ambulane/shared';

const EARTH_RADIUS_METERS = 6371000;

/**
 * Calculates Haversine distance in meters between two coordinates
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Calculates forward azimuth / initial bearing in degrees from point 1 to point 2 [0, 360)
 */
export function calculateBearing(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  const theta = Math.atan2(y, x);
  return ((theta * 180) / Math.PI + 360) % 360;
}

export function getCardinalDirection(bearing: number): string {
  const directions = [
    'North',
    'North-East',
    'East',
    'South-East',
    'South',
    'South-West',
    'West',
    'North-West'
  ];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

interface ProjectionResult {
  distanceToPolylineMeters: number;
  distanceAlongPolylineMeters: number;
  closestPoint: [number, number];
}

/**
 * Projects a point onto a line segment [p1, p2]
 */
function projectPointOntoSegment(
  pLat: number,
  pLon: number,
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number
): { closest: [number, number]; distanceMeters: number; t: number } {
  // Convert spherical delta to local planar coordinates centered at p
  const midLat = (aLat + bLat) / 2;
  const cosLat = Math.cos((midLat * Math.PI) / 180);

  const ax = (aLon - pLon) * cosLat;
  const ay = aLat - pLat;
  const bx = (bLon - pLon) * cosLat;
  const by = bLat - pLat;

  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;

  if (abLenSq === 0) {
    const dist = haversineDistance(pLat, pLon, aLat, aLon);
    return { closest: [aLat, aLon], distanceMeters: dist, t: 0 };
  }

  // Projection scalar t onto segment [0, 1]
  const apx = -ax;
  const apy = -ay;
  let t = (apx * abx + apy * aby) / abLenSq;
  t = Math.max(0, Math.min(1, t));

  const cLat = aLat + t * (bLat - aLat);
  const cLon = aLon + t * (bLon - aLon);
  const dist = haversineDistance(pLat, pLon, cLat, cLon);

  return { closest: [cLat, cLon], distanceMeters: dist, t };
}

/**
 * Projects a point onto a polyline to find distance to polyline and distance along polyline
 */
export function projectPointOntoPolyline(
  lat: number,
  lon: number,
  polyline: [number, number][]
): ProjectionResult {
  if (!polyline || polyline.length === 0) {
    return {
      distanceToPolylineMeters: 0,
      distanceAlongPolylineMeters: 0,
      closestPoint: [lat, lon]
    };
  }

  if (polyline.length === 1) {
    const dist = haversineDistance(lat, lon, polyline[0][0], polyline[0][1]);
    return {
      distanceToPolylineMeters: dist,
      distanceAlongPolylineMeters: 0,
      closestPoint: polyline[0]
    };
  }

  let minDistanceMeters = Infinity;
  let bestClosestPoint: [number, number] = polyline[0];
  let distanceAlongPolylineMeters = 0;
  let accumulatedLength = 0;

  for (let i = 0; i < polyline.length - 1; i++) {
    const p1 = polyline[i];
    const p2 = polyline[i + 1];
    const segmentLength = haversineDistance(p1[0], p1[1], p2[0], p2[1]);

    const proj = projectPointOntoSegment(lat, lon, p1[0], p1[1], p2[0], p2[1]);

    if (proj.distanceMeters < minDistanceMeters) {
      minDistanceMeters = proj.distanceMeters;
      bestClosestPoint = proj.closest;
      distanceAlongPolylineMeters = accumulatedLength + proj.t * segmentLength;
    }

    accumulatedLength += segmentLength;
  }

  return {
    distanceToPolylineMeters: minDistanceMeters,
    distanceAlongPolylineMeters,
    closestPoint: bestClosestPoint
  };
}

export interface ProximityEvaluation {
  isEligible: boolean;
  isApproaching: boolean;
  hasPassed: boolean;
  distanceMeters: number;
  guidance: LaneClearanceGuidance;
  reason?: string;
}

/**
 * Evaluates whether a normal user is within the emergency corridor and being approached by the ambulance
 */
export function evaluateUserAlertEligibility(
  ambulanceCoord: Coordinates,
  userCoord: Coordinates,
  routePolyline: [number, number][],
  options: {
    alertRadiusMeters?: number;
    corridorWidthMeters?: number;
    aheadBufferMeters?: number;
    behindBufferMeters?: number;
    ambulanceHeading?: number;
  } = {}
): ProximityEvaluation {
  const alertRadius = options.alertRadiusMeters ?? 300;
  const corridorWidth = options.corridorWidthMeters ?? 45;
  const aheadBuffer = options.aheadBufferMeters ?? 500;
  const behindBuffer = options.behindBufferMeters ?? 30;

  // Direct distance from ambulance to user
  const directDistance = haversineDistance(
    ambulanceCoord.latitude,
    ambulanceCoord.longitude,
    userCoord.latitude,
    userCoord.longitude
  );

  // If outside basic radius, not eligible
  if (directDistance > alertRadius) {
    return {
      isEligible: false,
      isApproaching: false,
      hasPassed: false,
      distanceMeters: Math.round(directDistance),
      guidance: createDefaultGuidance(directDistance),
      reason: 'OUTSIDE_RADIUS'
    };
  }

  // If no polyline, fallback to direct bearing and distance
  if (!routePolyline || routePolyline.length < 2) {
    const bearing = calculateBearing(
      ambulanceCoord.latitude,
      ambulanceCoord.longitude,
      userCoord.latitude,
      userCoord.longitude
    );
    const cardinal = getCardinalDirection(bearing);

    return {
      isEligible: true,
      isApproaching: true,
      hasPassed: false,
      distanceMeters: Math.round(directDistance),
      guidance: {
        directionText: `Approaching from ${cardinal} (~${Math.round(directDistance)}m away)`,
        laneInstruction:
          'Please give way safely and follow local traffic rules. Keep right when safe.',
        distanceMeters: Math.round(directDistance),
        estimatedArrivalSeconds: Math.max(10, Math.round(directDistance / 15)), // ~54 km/h approx
        urgencyLevel: directDistance < 150 ? 'CRITICAL' : 'HIGH'
      }
    };
  }

  // Project both onto polyline route
  const ambulanceProj = projectPointOntoPolyline(
    ambulanceCoord.latitude,
    ambulanceCoord.longitude,
    routePolyline
  );

  const userProj = projectPointOntoPolyline(
    userCoord.latitude,
    userCoord.longitude,
    routePolyline
  );

  // User distance from road corridor
  if (userProj.distanceToPolylineMeters > corridorWidth) {
    // User is far from the ambulance's route (e.g. on an unrelated parallel or cross street)
    return {
      isEligible: false,
      isApproaching: false,
      hasPassed: false,
      distanceMeters: Math.round(directDistance),
      guidance: createDefaultGuidance(directDistance),
      reason: 'OFF_ROUTE_CORRIDOR'
    };
  }

  // Delta along route: positive means user is ahead of ambulance
  const deltaAlongRoute =
    userProj.distanceAlongPolylineMeters -
    ambulanceProj.distanceAlongPolylineMeters;

  // Has the ambulance passed the user?
  if (deltaAlongRoute < -behindBuffer) {
    return {
      isEligible: false,
      isApproaching: false,
      hasPassed: true,
      distanceMeters: Math.round(directDistance),
      guidance: {
        directionText: 'Ambulance has passed your location',
        laneInstruction: 'Safe to resume normal driving. Thank you for clearing the way.',
        distanceMeters: Math.round(directDistance),
        estimatedArrivalSeconds: 0,
        urgencyLevel: 'MODERATE'
      },
      reason: 'AMBULANCE_PASSED'
    };
  }

  // Is user ahead within the warning window?
  if (deltaAlongRoute > aheadBuffer) {
    return {
      isEligible: false,
      isApproaching: false,
      hasPassed: false,
      distanceMeters: Math.round(directDistance),
      guidance: createDefaultGuidance(directDistance),
      reason: 'AHEAD_OUT_OF_WINDOW'
    };
  }

  // User is in the corridor and approaching!
  const bearingFromUser = calculateBearing(
    ambulanceCoord.latitude,
    ambulanceCoord.longitude,
    userCoord.latitude,
    userCoord.longitude
  );
  const cardinal = getCardinalDirection(bearingFromUser);

  const urgency: 'CRITICAL' | 'HIGH' =
    directDistance < 150 ? 'CRITICAL' : 'HIGH';

  // Determine lane clearance instruction based on distance and corridor
  let laneInstruction =
    'Pull over to the RIGHT curb safely and halt until emergency vehicle passes.';
  if (directDistance < 100) {
    laneInstruction =
      'IMMEDIATE: Ambulance directly behind! Safely pull over to the RIGHT side and stop.';
  } else if (directDistance < 200) {
    laneInstruction =
      'Ambulance approaching rapidly from behind. Clear the left/center lanes safely.';
  }

  return {
    isEligible: true,
    isApproaching: true,
    hasPassed: false,
    distanceMeters: Math.round(directDistance),
    guidance: {
      directionText: `Approaching from ${cardinal} (approx ${Math.round(directDistance)}m)`,
      laneInstruction,
      distanceMeters: Math.round(directDistance),
      estimatedArrivalSeconds: Math.max(5, Math.round(directDistance / 14)), // ~50 km/h
      urgencyLevel: urgency
    }
  };
}

function createDefaultGuidance(dist: number): LaneClearanceGuidance {
  return {
    directionText: 'Emergency vehicle nearby',
    laneInstruction: 'Please give way safely and follow local traffic rules.',
    distanceMeters: Math.round(dist),
    estimatedArrivalSeconds: 60,
    urgencyLevel: 'MODERATE'
  };
}
