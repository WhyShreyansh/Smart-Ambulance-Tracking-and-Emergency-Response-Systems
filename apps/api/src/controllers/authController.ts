import { Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { UserRole } from '@ambulane/shared';

export class AuthController {
  public static async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password, role } = req.body;
      if (!name || !email || !password || !role) {
        res.status(400).json({ error: 'Name, email, password, and role are required.' });
        return;
      }

      if (!Object.values(UserRole).includes(role)) {
        res.status(400).json({ error: 'Invalid user role specified.' });
        return;
      }

      const result = await AuthService.register(name, email, password, role);
      res.status(201).json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Registration failed.' });
    }
  }

  public static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const result = await AuthService.login(email, password);
      res.status(200).json(result);
    } catch (err: any) {
      res.status(401).json({ error: err.message || 'Invalid credentials.' });
    }
  }

  public static async demoLogin(req: Request, res: Response): Promise<void> {
    try {
      const { role } = req.body;
      const targetRole = role === 'AMBULANCE_DRIVER' ? UserRole.AMBULANCE_DRIVER : UserRole.NORMAL_USER;
      const result = await AuthService.demoLogin(targetRole);
      res.status(200).json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Demo login failed.' });
    }
  }

  public static async getMe(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized.' });
        return;
      }

      const user = await AuthService.getMe(req.user.id);
      res.status(200).json(user);
    } catch (err: any) {
      res.status(404).json({ error: err.message || 'User not found.' });
    }
  }

  public static async logout(req: Request, res: Response): Promise<void> {
    // JWT is stateless; client removes token. Endpoint provides explicit session termination signal.
    res.status(200).json({ message: 'Logged out successfully.' });
  }

  public static async refresh(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
    const token = AuthService.generateToken(req.user.id, req.user.name, req.user.email, req.user.role);
    res.status(200).json({ token });
  }
}
