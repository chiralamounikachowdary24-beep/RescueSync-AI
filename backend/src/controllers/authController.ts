import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { Driver } from '../models/Driver';
import { Supplier } from '../models/Supplier';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { registerSchema, loginSchema, adminCreateUserSchema } from '../validators/authValidator';
import { recordAudit } from '../services/auditService';

function signToken(userId: string, role: string, email: string): string {
  return jwt.sign({ userId, role, email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = registerSchema.parse(req.body);
    const existing = await User.findOne({ email: parsed.email.toLowerCase() });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const user = await User.create({
      name: parsed.name,
      email: parsed.email.toLowerCase(),
      passwordHash: parsed.password,
      role: parsed.role,
      organization: parsed.organization,
      phone: parsed.phone,
    });

    if (parsed.role === 'driver') {
      await Driver.create({
        userId: user._id,
        licenseNumber: `DL-${Date.now().toString().slice(-6)}`,
        phone: parsed.phone || '+91-9000000000',
        isAvailable: true,
      });
    } else if (parsed.role === 'supplier') {
      await Supplier.create({
        userId: user._id,
        name: parsed.organization || `${parsed.name} Relief Supplies`,
        registrationNumber: `SUP-${Date.now().toString().slice(-6)}`,
        contactEmail: user.email,
        contactPhone: parsed.phone || '+91-9000000000',
        location: {
          lat: 17.4065,
          lng: 78.4772,
          address: 'Hyderabad Logistics Hub',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        categories: ['Water', 'Food', 'Medical', 'Shelter'],
      });
    }

    const token = signToken(user._id.toString(), user.role, user.email);
    await recordAudit({
      actorId: user._id.toString(),
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      resourceType: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          organization: user.organization,
          phone: user.phone,
          isActive: user.isActive,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await User.findOne({ email: parsed.email.toLowerCase() }).select('+passwordHash');
    if (!user || !user.isActive) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await user.comparePassword(parsed.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user._id.toString(), user.role, user.email);
    await recordAudit({
      actorId: user._id.toString(),
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USER_LOGIN',
      resourceType: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      data: {
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          organization: user.organization,
          phone: user.phone,
          isActive: user.isActive,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Not authenticated', 401, 'UNAUTHORIZED');
    }
    const user = await User.findById(req.user._id).lean();
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const users = await User.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
}

export async function adminCreateUser(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = adminCreateUserSchema.parse(req.body);
    const existing = await User.findOne({ email: parsed.email.toLowerCase() });
    if (existing) {
      throw new AppError('Email already exists', 409, 'EMAIL_EXISTS');
    }
    const user = await User.create({
      name: parsed.name,
      email: parsed.email.toLowerCase(),
      passwordHash: parsed.password,
      role: parsed.role,
      organization: parsed.organization,
      phone: parsed.phone,
    });
    await recordAudit({
      actorId: req.user?._id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      action: 'ADMIN_USER_CREATED',
      resourceType: 'User',
      resourceId: user._id.toString(),
      details: { targetRole: parsed.role },
    });
    res.status(201).json({
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          organization: user.organization,
          isActive: user.isActive,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
    user.isActive = !user.isActive;
    await user.save();
    await recordAudit({
      actorId: req.user?._id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      action: 'USER_STATUS_TOGGLED',
      resourceType: 'User',
      resourceId: user._id.toString(),
      details: { isActive: user.isActive },
    });
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}
