import { Request, Response } from 'express';
import { TripService } from '../services/tripService';

export class TripController {
  public static async createTrip(req: Request, res: Response): Promise<void> {
    try {
      const driverId = req.user!.id;
      const {
        startLatitude,
        startLongitude,
        startAddress,
        destinationLatitude,
        destinationLongitude,
        destinationName,
        destinationAddress,
        routePolyline,
        distanceMeters,
        durationSeconds
      } = req.body;

      if (!startLatitude || !startLongitude || !destinationLatitude || !destinationLongitude || !destinationName) {
        res.status(400).json({ error: 'Start and destination coordinates are required.' });
        return;
      }

      if (!routePolyline || !Array.isArray(routePolyline) || routePolyline.length < 2) {
        res.status(400).json({ error: 'A valid route polyline is required.' });
        return;
      }

      const trip = await TripService.createTrip(driverId, {
        startLatitude,
        startLongitude,
        startAddress,
        destinationLatitude,
        destinationLongitude,
        destinationName,
        destinationAddress,
        routePolyline,
        distanceMeters: distanceMeters || 0,
        durationSeconds: durationSeconds || 0
      });

      res.status(201).json(trip);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to create trip.' });
    }
  }

  public static async startTrip(req: Request, res: Response): Promise<void> {
    try {
      const driverId = req.user!.id;
      const id = String(req.params.id);
      const trip = await TripService.startTrip(id, driverId);
      res.status(200).json(trip);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to start trip.' });
    }
  }

  public static async completeTrip(req: Request, res: Response): Promise<void> {
    try {
      const driverId = req.user!.id;
      const id = String(req.params.id);
      const trip = await TripService.completeTrip(id, driverId);
      res.status(200).json(trip);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to complete trip.' });
    }
  }

  public static async getActiveTrip(req: Request, res: Response): Promise<void> {
    try {
      const driverId = req.user?.role === 'AMBULANCE_DRIVER' ? req.user.id : undefined;
      const trip = await TripService.getActiveTrip(driverId);
      res.status(200).json(trip);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to retrieve active trip.' });
    }
  }

  public static async getTripById(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const trip = await TripService.getTripById(id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found.' });
        return;
      }
      res.status(200).json(trip);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to get trip.' });
    }
  }

  public static async getTripHistory(req: Request, res: Response): Promise<void> {
    try {
      const driverId = req.user?.role === 'AMBULANCE_DRIVER' ? req.user.id : undefined;
      const trips = await TripService.getTripHistory(driverId);
      res.status(200).json(trips);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to get trip history.' });
    }
  }

  public static async getActiveCorridorPoint(req: Request, res: Response): Promise<void> {
    try {
      const point = await TripService.getActiveCorridorPoint();
      res.status(200).json(point);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to get active corridor point.' });
    }
  }
}
