import { Request, Response } from 'express';
import { HospitalService } from '../services/hospitalService';

export class HospitalController {
  public static async getAllHospitals(req: Request, res: Response): Promise<void> {
    try {
      const hospitals = await HospitalService.getAllHospitals();
      res.status(200).json(hospitals);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to get hospitals.' });
    }
  }

  public static async searchHospitals(req: Request, res: Response): Promise<void> {
    try {
      const query = (req.query.q as string) || '';
      const hospitals = await HospitalService.searchHospitals(query);
      res.status(200).json(hospitals);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to search hospitals.' });
    }
  }
}
