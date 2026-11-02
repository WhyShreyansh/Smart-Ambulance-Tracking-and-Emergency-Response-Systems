import { Request, Response } from 'express';
import { RoutingService } from '../services/routingService';
import { GeocodingService } from '../services/geocodingService';

export class RouteController {
  public static async calculateRoute(req: Request, res: Response): Promise<void> {
    try {
      const startLat = parseFloat(req.query.startLat as string);
      const startLon = parseFloat(req.query.startLon as string);
      const destLat = parseFloat(req.query.destLat as string);
      const destLon = parseFloat(req.query.destLon as string);

      if (isNaN(startLat) || isNaN(startLon) || isNaN(destLat) || isNaN(destLon)) {
        res.status(400).json({ error: 'Valid startLat, startLon, destLat, and destLon parameters are required.' });
        return;
      }

      const route = await RoutingService.calculateRoute(startLat, startLon, destLat, destLon);
      res.status(200).json(route);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Route calculation failed.' });
    }
  }

  public static async searchAddress(req: Request, res: Response): Promise<void> {
    try {
      const q = (req.query.q as string) || '';
      const results = await GeocodingService.searchAddress(q);
      res.status(200).json(results);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Address search failed.' });
    }
  }

  public static async reverseGeocode(req: Request, res: Response): Promise<void> {
    try {
      const lat = parseFloat(req.query.lat as string);
      const lon = parseFloat(req.query.lon as string);

      if (isNaN(lat) || isNaN(lon)) {
        res.status(400).json({ error: 'Valid lat and lon parameters are required.' });
        return;
      }

      const address = await GeocodingService.reverseGeocode(lat, lon);
      res.status(200).json({ address, latitude: lat, longitude: lon });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Reverse geocoding failed.' });
    }
  }
}
