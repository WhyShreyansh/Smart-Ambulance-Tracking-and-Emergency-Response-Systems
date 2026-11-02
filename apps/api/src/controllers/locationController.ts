import { Request, Response } from 'express';
import { LocationService } from '../services/locationService';

export class LocationController {
  public static async updateLocation(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { latitude, longitude } = req.body;

      if (latitude === undefined || longitude === undefined) {
        res.status(400).json({ error: 'Latitude and longitude are required.' });
        return;
      }

      const record = await LocationService.updateUserLocation(userId, latitude, longitude);
      res.status(200).json(record);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to update location.' });
    }
  }

  public static async getNearbyAlerts(req: Request, res: Response): Promise<void> {
    try {
      const lat = parseFloat(req.query.lat as string);
      const lon = parseFloat(req.query.lon as string);

      if (isNaN(lat) || isNaN(lon)) {
        res.status(400).json({ error: 'Valid lat and lon query parameters are required.' });
        return;
      }

      const alerts = await LocationService.getNearbyAlertsForLocation(lat, lon);
      res.status(200).json(alerts);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to check nearby alerts.' });
    }
  }
}
