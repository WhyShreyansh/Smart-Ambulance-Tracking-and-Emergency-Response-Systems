import request from 'supertest';
import { app } from '../src/server';
import { prisma } from '../src/config/prisma';

describe('API Integration & Authorization Tests', () => {
  let driverToken: string;
  let normalUserToken: string;
  let testTripId: string;

  beforeAll(async () => {
    // Demo login for driver and normal user
    const driverRes = await request(app)
      .post('/api/auth/demo-login')
      .send({ role: 'AMBULANCE_DRIVER' });
    driverToken = driverRes.body.token;

    const userRes = await request(app)
      .post('/api/auth/demo-login')
      .send({ role: 'NORMAL_USER' });
    normalUserToken = userRes.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  test('POST /api/auth/me returns current user identity', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${driverToken}`);

    expect(res.status).toBe(200);
    expect(res.body.role).toBe('AMBULANCE_DRIVER');
  });

  test('NORMAL_USER is forbidden from creating an ambulance trip (Server-side Role Check)', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${normalUserToken}`)
      .send({
        startLatitude: 37.7749,
        startLongitude: -122.4194,
        destinationLatitude: 37.7886,
        destinationLongitude: -122.4072,
        destinationName: 'Hospital',
        routePolyline: [[37.7749, -122.4194], [37.7886, -122.4072]]
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Access denied');
  });

  test('AMBULANCE_DRIVER can create and start a trip', async () => {
    const polyline: [number, number][] = [
      [37.7749, -122.4194],
      [37.7770, -122.4170],
      [37.7886, -122.4072]
    ];

    const createRes = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        startLatitude: 37.7749,
        startLongitude: -122.4194,
        destinationLatitude: 37.7886,
        destinationLongitude: -122.4072,
        destinationName: 'Metro General Emergency Hospital',
        routePolyline: polyline,
        distanceMeters: 2400,
        durationSeconds: 320
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBeDefined();
    expect(createRes.body.status).toBe('PLANNED');
    testTripId = createRes.body.id;

    // Start trip
    const startRes = await request(app)
      .post(`/api/trips/${testTripId}/start`)
      .set('Authorization', `Bearer ${driverToken}`);

    expect(startRes.status).toBe(200);
    expect(startRes.body.status).toBe('EN_ROUTE_TO_HOSPITAL');
  });

  test('NORMAL_USER is forbidden from activating an emergency alert', async () => {
    const res = await request(app)
      .post('/api/alerts/activate')
      .set('Authorization', `Bearer ${normalUserToken}`)
      .send({ tripId: testTripId });

    expect(res.status).toBe(403);
  });

  test('AMBULANCE_DRIVER activates alert with server-side deduplication', async () => {
    // First activation
    const alert1Res = await request(app)
      .post('/api/alerts/activate')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ tripId: testTripId, radiusMeters: 300 });

    expect(alert1Res.status).toBe(200);
    expect(alert1Res.body.alert.status).toBe('ACTIVE');
    expect(alert1Res.body.wasDeduplicated).toBe(false);

    // Immediate second activation (should trigger deduplication / cooldown safeguard)
    const alert2Res = await request(app)
      .post('/api/alerts/activate')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ tripId: testTripId, radiusMeters: 300 });

    expect(alert2Res.status).toBe(200);
    expect(alert2Res.body.wasDeduplicated).toBe(true);
    expect(alert2Res.body.alert.id).toBe(alert1Res.body.alert.id);
  });

  test('Trip completion marks trip completed and expires alerts', async () => {
    const completeRes = await request(app)
      .post(`/api/trips/${testTripId}/complete`)
      .set('Authorization', `Bearer ${driverToken}`);

    expect(completeRes.status).toBe(200);
    expect(completeRes.body.status).toBe('COMPLETED');

    // Verify alert is marked expired
    const activeAlerts = await request(app)
      .get('/api/alerts/active')
      .set('Authorization', `Bearer ${driverToken}`);

    const found = activeAlerts.body.find((a: any) => a.tripId === testTripId);
    expect(found).toBeUndefined();
  });
});
