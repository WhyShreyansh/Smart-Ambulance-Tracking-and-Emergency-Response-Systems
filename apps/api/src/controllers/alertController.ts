import { Request, Response } from 'express';
import { AlertService } from '../services/alertService';

export class AlertController {
  public static async activateAlert(req: Request, res: Response): Promise<void> {
    try {
      const driverId = req.user!.id;
      const { tripId, radiusMeters, currentLocation } = req.body;

      if (!tripId) {
        res.status(400).json({ error: 'Trip ID is required to activate an alert.' });
        return;
      }

      const result = await AlertService.activateAlert(
        tripId,
        driverId,
        radiusMeters,
        currentLocation
      );

      res.status(200).json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to activate emergency alert.' });
    }
  }

  public static async deactivateAlert(req: Request, res: Response): Promise<void> {
    try {
      const driverId = req.user!.id;
      const { tripId } = req.body;

      if (!tripId) {
        res.status(400).json({ error: 'Trip ID is required to deactivate an alert.' });
        return;
      }

      const result = await AlertService.deactivateAlert(tripId, driverId);
      res.status(200).json({ message: 'Emergency alert deactivated.', result });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to deactivate alert.' });
    }
  }

  public static async getActiveAlerts(req: Request, res: Response): Promise<void> {
    try {
      const alerts = await AlertService.getActiveAlerts();
      res.status(200).json(alerts);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to get active alerts.' });
    }
  }

  public static async getAlertById(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const alert = await AlertService.getAlertById(id);
      if (!alert) {
        res.status(404).json({ error: 'Alert not found.' });
        return;
      }
      res.status(200).json(alert);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to get alert.' });
    }
  }

  public static async acknowledgeAlert(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const id = String(req.params.id);
      const record = await AlertService.acknowledgeAlert(id, userId);
      res.status(200).json({ message: 'Alert acknowledged.', record });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to acknowledge alert.' });
    }
  }
}
