import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import {
  SOCKET_EVENTS,
  UserRole,
  Coordinates,
  AmbulanceLocationUpdatePayload,
  EmergencyActivatePayload,
  EmergencyAlertPayload,
  EmergencyAlertExpiredPayload,
  AmbulanceBroadcastPayload
} from '@ambulane/shared';
import { config } from '../config/env';
import { prisma } from '../config/prisma';
import { logger } from '../utils/logger';
import { evaluateUserAlertEligibility } from '../utils/geospatial';
import { AlertService } from '../services/alertService';
import { TripService } from '../services/tripService';

interface AuthenticatedSocketUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface ConnectedUserRecord {
  socketId: string;
  user: AuthenticatedSocketUser;
  location?: Coordinates;
  activeAlerts: Set<string>; // alertIds user is currently receiving
}

export class SocketManager {
  private static io: SocketIOServer;
  // Map of userId -> ConnectedUserRecord
  private static connectedUsers = new Map<string, ConnectedUserRecord>();
  // Active ambulance trip cache: tripId -> { trip, polyline, currentCoord, activeAlertId }
  private static activeTrips = new Map<string, {
    tripId: string;
    ambulanceId: string;
    driverId: string;
    polyline: [number, number][];
    currentCoord: Coordinates;
    activeAlertId?: string;
    radiusMeters: number;
    destinationName: string;
    vehicleNumber: string;
  }>();

  public static initialize(io: SocketIOServer) {
    this.io = io;

    // Authentication middleware for Socket.IO
    this.io.use((socket, next) => {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.query?.token ||
        (socket.handshake.headers.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.split(' ')[1]
          : null);

      if (!token) {
        // Allow anonymous read-only if demo, but tag as unauthenticated
        logger.warn(`Unauthenticated socket connection attempt: ${socket.id}`);
        return next(new Error('Authentication required'));
      }

      try {
        const decoded = jwt.verify(token as string, config.jwtSecret) as AuthenticatedSocketUser;
        (socket as any).user = decoded;
        next();
      } catch (err: any) {
        logger.error(`Socket auth failed: ${err.message}`);
        next(new Error('Authentication failed: Invalid token'));
      }
    });

    this.io.on('connection', (socket: Socket) => {
      const user = (socket as any).user as AuthenticatedSocketUser;
      if (!user) return;

      logger.info(`User connected to Socket.IO: ${user.name} (${user.role}) [socket: ${socket.id}]`);

      // Store in connected users registry
      this.connectedUsers.set(user.id, {
        socketId: socket.id,
        user,
        activeAlerts: new Set()
      });

      // Join individual user room
      socket.join(`user:${user.id}`);
      if (user.role === UserRole.AMBULANCE_DRIVER) {
        socket.join(`driver:${user.id}`);
      } else {
        socket.join('role:normal_users');
      }

      this.registerSocketHandlers(socket, user);

      socket.on('disconnect', () => {
        logger.info(`Socket disconnected: ${user.name} (${socket.id})`);
        this.connectedUsers.delete(user.id);
      });
    });
  }

  private static registerSocketHandlers(socket: Socket, user: AuthenticatedSocketUser) {
    // -------------------------------------------------------------------------
    // DRIVER EVENTS (Role Guarded)
    // -------------------------------------------------------------------------
    socket.on(SOCKET_EVENTS.DRIVER_JOIN_TRIP, async (data: { tripId: string }) => {
      if (user.role !== UserRole.AMBULANCE_DRIVER) {
        socket.emit(SOCKET_EVENTS.EMERGENCY_ERROR, { message: 'Only ambulance drivers can join trip rooms' });
        return;
      }
      socket.join(`trip:${data.tripId}`);
      logger.info(`Driver ${user.name} joined trip room trip:${data.tripId}`);
    });

    socket.on(SOCKET_EVENTS.TRIP_START, async (data: { tripId: string }) => {
      if (user.role !== UserRole.AMBULANCE_DRIVER) return;
      try {
        const trip = await TripService.startTrip(data.tripId, user.id);
        
        // Register in active trip cache
        this.activeTrips.set(trip.id, {
          tripId: trip.id,
          ambulanceId: trip.ambulanceId,
          driverId: user.id,
          polyline: trip.routePolyline,
          currentCoord: { latitude: trip.startLatitude, longitude: trip.startLongitude },
          radiusMeters: config.alertRadiusMeters,
          destinationName: trip.destinationName,
          vehicleNumber: trip.ambulance.vehicleNumber
        });

        this.io.to(`trip:${trip.id}`).emit(SOCKET_EVENTS.TRIP_STATUS_UPDATE, {
          tripId: trip.id,
          status: trip.status
        });
      } catch (err: any) {
        socket.emit(SOCKET_EVENTS.EMERGENCY_ERROR, { message: err.message });
      }
    });

    socket.on(SOCKET_EVENTS.EMERGENCY_ACTIVATE, async (data: EmergencyActivatePayload) => {
      if (user.role !== UserRole.AMBULANCE_DRIVER) {
        socket.emit(SOCKET_EVENTS.EMERGENCY_ERROR, { message: 'Unauthorized role.' });
        return;
      }

      try {
        const cachedTrip = this.activeTrips.get(data.tripId);
        const result = await AlertService.activateAlert(
          data.tripId,
          user.id,
          data.radiusMeters || config.alertRadiusMeters,
          cachedTrip?.currentCoord
        );

        if (cachedTrip) {
          cachedTrip.activeAlertId = result.alert.id;
          cachedTrip.radiusMeters = result.alert.radiusMeters;
        }

        // Notify driver
        socket.emit(SOCKET_EVENTS.EMERGENCY_ACTIVATION_CONFIRMED, {
          alertId: result.alert.id,
          eligibleUsersCount: result.eligibleUserCount,
          activatedAt: result.alert.activatedAt
        });

        // Broadcast to eligible normal road users
        for (const target of result.eligibleTargets) {
          const userRecord = this.connectedUsers.get(target.userId);
          if (userRecord) {
            userRecord.activeAlerts.add(result.alert.id);
          }

          const alertPayload: EmergencyAlertPayload = {
            alertId: result.alert.id,
            tripId: data.tripId,
            vehicleNumber: result.alert.trip.ambulance.vehicleNumber,
            ambulanceLocation: cachedTrip?.currentCoord || {
              latitude: result.alert.trip.startLatitude,
              longitude: result.alert.trip.startLongitude
            },
            distanceMeters: target.distanceMeters,
            directionText: target.guidance.directionText,
            laneInstruction: target.guidance.laneInstruction,
            destinationName: result.alert.trip.destinationName,
            activatedAt: result.alert.activatedAt.toISOString(),
            urgencyLevel: target.guidance.urgencyLevel
          };

          this.io.to(`user:${target.userId}`).emit(SOCKET_EVENTS.EMERGENCY_ALERT, alertPayload);
        }

        logger.info(`Alert ${result.alert.id} activated. Sent to ${result.eligibleUserCount} eligible road users.`);
      } catch (err: any) {
        socket.emit(SOCKET_EVENTS.EMERGENCY_ERROR, { message: err.message });
      }
    });

    socket.on(SOCKET_EVENTS.EMERGENCY_DEACTIVATE, async (data: { tripId: string }) => {
      if (user.role !== UserRole.AMBULANCE_DRIVER) return;
      try {
        await AlertService.deactivateAlert(data.tripId, user.id);
        const cached = this.activeTrips.get(data.tripId);
        if (cached) {
          cached.activeAlertId = undefined;
        }

        // Broadcast expiry to all normal users
        this.io.emit(SOCKET_EVENTS.EMERGENCY_ALERT_EXPIRED, {
          tripId: data.tripId,
          reason: 'DEACTIVATED',
          message: 'The emergency alert has been deactivated by the ambulance crew.'
        });
      } catch (err: any) {
        socket.emit(SOCKET_EVENTS.EMERGENCY_ERROR, { message: err.message });
      }
    });

    socket.on(SOCKET_EVENTS.TRIP_COMPLETE, async (data: { tripId: string }) => {
      if (user.role !== UserRole.AMBULANCE_DRIVER) return;
      try {
        const trip = await TripService.completeTrip(data.tripId, user.id);
        this.activeTrips.delete(data.tripId);

        this.io.emit(SOCKET_EVENTS.EMERGENCY_ALERT_EXPIRED, {
          tripId: data.tripId,
          reason: 'COMPLETED',
          message: 'The ambulance has arrived at its destination.'
        });

        this.io.to(`trip:${trip.id}`).emit(SOCKET_EVENTS.TRIP_STATUS_UPDATE, {
          tripId: trip.id,
          status: trip.status
        });
      } catch (err: any) {
        socket.emit(SOCKET_EVENTS.EMERGENCY_ERROR, { message: err.message });
      }
    });

    // Real-time location movement update from driver / simulator
    socket.on(
      SOCKET_EVENTS.AMBULANCE_LOCATION_UPDATE,
      async (data: AmbulanceLocationUpdatePayload) => {
        if (user.role !== UserRole.AMBULANCE_DRIVER) return;

        let activeTrip = this.activeTrips.get(data.tripId);
        if (!activeTrip) {
          const dbTrip = await TripService.getTripById(data.tripId);
          if (dbTrip) {
            const activeAlert = dbTrip.alerts?.find((a: any) => a.status === 'ACTIVE');
            activeTrip = {
              tripId: dbTrip.id,
              ambulanceId: dbTrip.ambulanceId,
              driverId: dbTrip.driverId,
              polyline: dbTrip.routePolyline,
              currentCoord: { latitude: data.latitude, longitude: data.longitude },
              activeAlertId: activeAlert?.id,
              radiusMeters: activeAlert?.radiusMeters || config.alertRadiusMeters,
              destinationName: dbTrip.destinationName,
              vehicleNumber: dbTrip.ambulance?.vehicleNumber || 'AMB-EMERGENCY'
            };
            this.activeTrips.set(dbTrip.id, activeTrip);
          }
        }

        if (!activeTrip) return;

        // Update current coordinate
        activeTrip.currentCoord = { latitude: data.latitude, longitude: data.longitude };

        // If emergency alert is active, run route corridor & proximity evaluation
        if (activeTrip.activeAlertId) {
          let eligibleCount = 0;

          // Check every connected normal user
          for (const [userId, userRecord] of this.connectedUsers.entries()) {
            if (userRecord.user.role !== UserRole.NORMAL_USER || !userRecord.location) continue;

            const evalResult = evaluateUserAlertEligibility(
              activeTrip.currentCoord,
              userRecord.location,
              activeTrip.polyline,
              {
                alertRadiusMeters: activeTrip.radiusMeters,
                corridorWidthMeters: config.alertCorridorWidthMeters,
                aheadBufferMeters: config.alertAheadBufferMeters,
                behindBufferMeters: config.alertBehindBufferMeters
              }
            );

            const hasActiveAlert = userRecord.activeAlerts.has(activeTrip.activeAlertId);

            if (evalResult.isEligible && evalResult.isApproaching) {
              eligibleCount++;

              if (!hasActiveAlert) {
                // Newly approached user: send alert!
                userRecord.activeAlerts.add(activeTrip.activeAlertId);
                const alertPayload: EmergencyAlertPayload = {
                  alertId: activeTrip.activeAlertId,
                  tripId: activeTrip.tripId,
                  vehicleNumber: activeTrip.vehicleNumber,
                  ambulanceLocation: activeTrip.currentCoord,
                  distanceMeters: evalResult.distanceMeters,
                  directionText: evalResult.guidance.directionText,
                  laneInstruction: evalResult.guidance.laneInstruction,
                  destinationName: activeTrip.destinationName,
                  activatedAt: new Date().toISOString(),
                  urgencyLevel: evalResult.guidance.urgencyLevel
                };
                this.io.to(`user:${userId}`).emit(SOCKET_EVENTS.EMERGENCY_ALERT, alertPayload);
              } else {
                // Already alerted user: send live coordinate and updated distance
                const locPayload: AmbulanceBroadcastPayload = {
                  tripId: activeTrip.tripId,
                  latitude: data.latitude,
                  longitude: data.longitude,
                  heading: data.heading,
                  speedKmh: data.speedKmh,
                  distanceMetersToUser: evalResult.distanceMeters
                };
                this.io.to(`user:${userId}`).emit(SOCKET_EVENTS.AMBULANCE_LOCATION, locPayload);
              }
            } else if (hasActiveAlert && (evalResult.hasPassed || !evalResult.isEligible)) {
              // Ambulance has passed or user moved out of corridor: expire alert!
              userRecord.activeAlerts.delete(activeTrip.activeAlertId);
              const expiredPayload: EmergencyAlertExpiredPayload = {
                alertId: activeTrip.activeAlertId,
                tripId: activeTrip.tripId,
                reason: evalResult.hasPassed ? 'PASSED' : 'OUT_OF_RANGE',
                message: evalResult.hasPassed
                  ? 'The ambulance has passed your location safely. Resume normal driving.'
                  : 'You are now safely out of the emergency corridor.'
              };
              this.io.to(`user:${userId}`).emit(SOCKET_EVENTS.EMERGENCY_ALERT_EXPIRED, expiredPayload);
            }
          }

          // Emit eligible count to driver
          socket.emit(SOCKET_EVENTS.EMERGENCY_ELIGIBLE_USER_COUNT, {
            alertId: activeTrip.activeAlertId,
            eligibleUsersCount: eligibleCount
          });
        }
      }
    );

    // -------------------------------------------------------------------------
    // NORMAL USER EVENTS
    // -------------------------------------------------------------------------
    const evaluateAndNotifyUser = async (data: Coordinates) => {
      const record = this.connectedUsers.get(user.id);
      if (record) {
        record.location = { latitude: data.latitude, longitude: data.longitude };
      }

      // Check if activeTrips cache needs refreshing from DB
      if (this.activeTrips.size === 0) {
        try {
          const dbTrips = await prisma.trip.findMany({
            where: { status: 'EN_ROUTE_TO_HOSPITAL' },
            include: {
              ambulance: true,
              alerts: { where: { status: 'ACTIVE' }, take: 1 }
            }
          });
          for (const t of dbTrips) {
            const actAlert = t.alerts[0];
            if (actAlert) {
              this.activeTrips.set(t.id, {
                tripId: t.id,
                ambulanceId: t.ambulanceId,
                driverId: t.driverId,
                polyline: JSON.parse(t.routePolyline),
                currentCoord: {
                  latitude: actAlert.currentLatitude ?? t.startLatitude,
                  longitude: actAlert.currentLongitude ?? t.startLongitude
                },
                activeAlertId: actAlert.id,
                radiusMeters: actAlert.radiusMeters,
                destinationName: t.destinationName,
                vehicleNumber: t.ambulance.vehicleNumber
              });
            }
          }
        } catch (e) {
          logger.error('Failed to sync active trips from DB for location evaluation', e);
        }
      }

      // Evaluate proximity to any active emergency alert
      for (const [tripId, trip] of this.activeTrips.entries()) {
        if (!trip.activeAlertId) continue;
        const evalResult = evaluateUserAlertEligibility(
          trip.currentCoord,
          data,
          trip.polyline,
          {
            alertRadiusMeters: trip.radiusMeters,
            corridorWidthMeters: config.alertCorridorWidthMeters,
            aheadBufferMeters: config.alertAheadBufferMeters,
            behindBufferMeters: config.alertBehindBufferMeters
          }
        );

        const hasActiveAlert = record?.activeAlerts.has(trip.activeAlertId);

        if (evalResult.isEligible && evalResult.isApproaching) {
          record?.activeAlerts.add(trip.activeAlertId);
          socket.emit(SOCKET_EVENTS.EMERGENCY_ALERT, {
            alertId: trip.activeAlertId,
            tripId: trip.tripId,
            vehicleNumber: trip.vehicleNumber,
            ambulanceLocation: trip.currentCoord,
            distanceMeters: evalResult.distanceMeters,
            directionText: evalResult.guidance.directionText,
            laneInstruction: evalResult.guidance.laneInstruction,
            destinationName: trip.destinationName,
            activatedAt: new Date().toISOString(),
            urgencyLevel: evalResult.guidance.urgencyLevel
          });
        } else if (hasActiveAlert && (evalResult.hasPassed || !evalResult.isEligible)) {
          record?.activeAlerts.delete(trip.activeAlertId);
          socket.emit(SOCKET_EVENTS.EMERGENCY_ALERT_EXPIRED, {
            alertId: trip.activeAlertId,
            tripId: trip.tripId,
            reason: evalResult.hasPassed ? 'PASSED' : 'OUT_OF_RANGE',
            message: evalResult.hasPassed
              ? 'The ambulance has passed your location safely. Resume normal driving.'
              : 'You are now safely out of the emergency corridor.'
          });
        }
      }
    };

    socket.on(SOCKET_EVENTS.USER_REGISTER_LOCATION, async (data: Coordinates) => {
      // Persist in DB asynchronously
      await prisma.userLocation.upsert({
        where: { userId: user.id },
        create: { userId: user.id, latitude: data.latitude, longitude: data.longitude },
        update: { latitude: data.latitude, longitude: data.longitude }
      });

      await evaluateAndNotifyUser(data);
    });

    socket.on(SOCKET_EVENTS.USER_LOCATION_UPDATE, async (data: Coordinates) => {
      await evaluateAndNotifyUser(data);
    });

    socket.on(SOCKET_EVENTS.USER_ACKNOWLEDGE_ALERT, async (data: { alertId: string }) => {
      try {
        await AlertService.acknowledgeAlert(data.alertId, user.id);
        logger.info(`User ${user.name} acknowledged alert ${data.alertId}`);
      } catch (err: any) {
        logger.error(`Error acknowledging alert: ${err.message}`);
      }
    });
  }

  public static getIO(): SocketIOServer {
    return this.io;
  }
}
