import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRole, AuthResponse, UserSummary } from '@ambulane/shared';
import { prisma } from '../config/prisma';
import { config } from '../config/env';

export class AuthService {
  public static async register(
    name: string,
    email: string,
    password: string,
    role: UserRole
  ): Promise<AuthResponse> {
    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existing) {
      throw new Error('User with this email already exists.');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        role,
        ...(role === UserRole.AMBULANCE_DRIVER
          ? {
              ambulances: {
                create: {
                  vehicleNumber: `AMB-${Math.floor(100 + Math.random() * 900)}-EMERGENCY`,
                  status: 'AVAILABLE'
                }
              }
            }
          : {})
      }
    });

    const token = this.generateToken(user.id, user.name, user.email, user.role as UserRole);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role as UserRole,
        createdAt: user.createdAt.toISOString()
      },
      token
    };
  }

  public static async login(email: string, password: string): Promise<AuthResponse> {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      throw new Error('Invalid email or password.');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new Error('Invalid email or password.');
    }

    const token = this.generateToken(user.id, user.name, user.email, user.role as UserRole);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role as UserRole,
        createdAt: user.createdAt.toISOString()
      },
      token
    };
  }

  public static async demoLogin(role: UserRole): Promise<AuthResponse> {
    const email = role === UserRole.AMBULANCE_DRIVER ? 'driver@ambulance.org' : 'sarah@road.org';
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      // Fallback: register if missing
      return this.register(
        role === UserRole.AMBULANCE_DRIVER ? 'Demo Paramedic' : 'Demo Commuter',
        email,
        'password123',
        role
      );
    }

    const token = this.generateToken(user.id, user.name, user.email, user.role as UserRole);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role as UserRole,
        createdAt: user.createdAt.toISOString()
      },
      token
    };
  }

  public static async getMe(userId: string): Promise<UserSummary> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        ambulances: true
      }
    });

    if (!user) {
      throw new Error('User not found.');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
      createdAt: user.createdAt.toISOString()
    };
  }

  public static generateToken(id: string, name: string, email: string, role: UserRole): string {
    return jwt.sign(
      { id, name, email, role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn as any }
    );
  }
}
