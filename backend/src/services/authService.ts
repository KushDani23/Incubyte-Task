import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/userRepository';
import { AuthPayload, PublicUser, User, UserRole } from '../types';
import { ConflictError, UnauthorizedError, ValidationError } from '../utils/errors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthResponse {
  user: PublicUser;
  token: string;
}

export class AuthService {
  private readonly jwtSecret: string;

  constructor(private readonly userRepo: UserRepository, jwtSecret?: string) {
    this.jwtSecret = jwtSecret ?? process.env.JWT_SECRET ?? 'dev-jwt-secret-key';
  }

  async register(input: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
  }): Promise<AuthResponse> {
    const name = input.name?.trim();
    const email = input.email?.trim().toLowerCase();
    const password = input.password;

    if (!name) {
      throw new ValidationError('Name is required');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new ValidationError('A valid email is required');
    }
    if (!password || password.length < 6) {
      throw new ValidationError('Password must be at least 6 characters long');
    }

    const existing = this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.userRepo.create({
      name,
      email,
      passwordHash,
      role: input.role ?? 'user',
    });

    return {
      user: this.toPublicUser(user),
      token: this.signToken(user),
    };
  }

  async login(input: { email: string; password: string }): Promise<AuthResponse> {
    const email = input.email?.trim().toLowerCase();
    const password = input.password;

    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const user = this.userRepo.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    return {
      user: this.toPublicUser(user),
      token: this.signToken(user),
    };
  }

  verifyToken(token: string): AuthPayload {
    try {
      return jwt.verify(token, this.jwtSecret) as AuthPayload;
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  private signToken(user: User): string {
    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '24h' });
  }

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
