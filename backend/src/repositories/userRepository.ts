import Database from 'better-sqlite3';
import { User, UserRole } from '../types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): User | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email.toLowerCase()) as UserRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  findById(id: number): User | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  create(input: { name: string; email: string; passwordHash: string; role?: UserRole }): User {
    const role: UserRole = input.role ?? 'user';
    const result = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(input.name.trim(), input.email.toLowerCase().trim(), input.passwordHash, role);

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load created user');
    }
    return created;
  }

  private mapRow(row: UserRow): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at,
    };
  }
}
