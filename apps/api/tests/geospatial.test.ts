import {
  haversineDistance,
  calculateBearing,
  projectPointOntoPolyline,
  evaluateUserAlertEligibility
} from '../src/utils/geospatial';

describe('Geospatial Alerting Logic Tests', () => {
  const ambulancePos = { latitude: 37.7749, longitude: -122.4194 };
  const routePolyline: [number, number][] = [
    [37.7749, -122.4194],
    [37.7770, -122.4170],
    [37.7800, -122.4140],
    [37.7850, -122.4100],
    [37.7886, -122.4072]
  ];

  test('Haversine distance calculates accurate distance between coordinates', () => {
    // Distance between 37.7749,-122.4194 and 37.7770,-122.4170 is approximately 312m
    const dist = haversineDistance(37.7749, -122.4194, 37.7770, -122.4170);
    expect(dist).toBeGreaterThan(290);
    expect(dist).toBeLessThan(330);
  });

  test('Bearing accurately computes direction', () => {
    const bearing = calculateBearing(37.7749, -122.4194, 37.7770, -122.4170);
    // Heading north-east (~40-50 degrees)
    expect(bearing).toBeGreaterThan(30);
    expect(bearing).toBeLessThan(60);
  });

  test('Point-to-polyline projection calculates correct perpendicular distance', () => {
    // User right on the polyline segment
    const onRoute = projectPointOntoPolyline(37.7770, -122.4170, routePolyline);
    expect(onRoute.distanceToPolylineMeters).toBeLessThan(1);

    // User far away on parallel street (e.g. 200m away)
    const offRoute = projectPointOntoPolyline(37.7745, -122.4230, routePolyline);
    expect(offRoute.distanceToPolylineMeters).toBeGreaterThan(100);
  });

  test('Proximity evaluation alerts user ahead in 300m corridor', () => {
    // User at ~200m ahead directly in path
    const userAhead = { latitude: 37.7760, longitude: -122.4182 };
    const evalResult = evaluateUserAlertEligibility(ambulancePos, userAhead, routePolyline, {
      alertRadiusMeters: 300,
      corridorWidthMeters: 45
    });

    expect(evalResult.isEligible).toBe(true);
    expect(evalResult.isApproaching).toBe(true);
    expect(evalResult.hasPassed).toBe(false);
    expect(evalResult.distanceMeters).toBeLessThanOrEqual(300);
    expect(evalResult.guidance.laneInstruction).toBeDefined();
  });

  test('Proximity evaluation excludes users off-route (unrelated roads)', () => {
    // User within 250m direct Euclidean distance, but on a perpendicular street 100m away from corridor
    const userOffCorridor = { latitude: 37.7740, longitude: -122.4170 };
    const evalResult = evaluateUserAlertEligibility(ambulancePos, userOffCorridor, routePolyline, {
      alertRadiusMeters: 300,
      corridorWidthMeters: 40
    });

    expect(evalResult.isEligible).toBe(false);
    expect(evalResult.reason).toBe('OFF_ROUTE_CORRIDOR');
  });

  test('Proximity evaluation expires alert when ambulance has passed user', () => {
    // Ambulance advanced to waypoint 3 (37.7800, -122.4140)
    const advancedAmbulance = { latitude: 37.7800, longitude: -122.4140 };
    // User was back at waypoint 1 (37.7750, -122.4190)
    const passedUser = { latitude: 37.7750, longitude: -122.4190 };

    const evalResult = evaluateUserAlertEligibility(advancedAmbulance, passedUser, routePolyline, {
      alertRadiusMeters: 1000,
      corridorWidthMeters: 50,
      behindBufferMeters: 20
    });

    expect(evalResult.isApproaching).toBe(false);
    expect(evalResult.hasPassed).toBe(true);
    expect(evalResult.reason).toBe('AMBULANCE_PASSED');
  });
});
