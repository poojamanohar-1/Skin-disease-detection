export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
}

// In-memory storage for Vercel compatibility
// Note: This resets on each deployment and serverless function cold start
// For production, use a proper database like:
// - Vercel Postgres
// - MongoDB Atlas
// - Supabase
// - PlanetScale
class UserStorage {
  private static users: User[] = [
    {
      id: '1',
      email: 'demo@example.com',
      password: 'Demo@123',
      name: 'Demo User'
    }
  ];

  static getAll(): User[] {
    return this.users;
  }

  static findByEmail(email: string): User | undefined {
    return this.users.find(u => u.email === email);
  }

  static findByCredentials(email: string, password: string): User | undefined {
    return this.users.find(u => u.email === email && u.password === password);
  }

  static add(user: User): void {
    this.users.push(user);
  }
}

export default UserStorage;
