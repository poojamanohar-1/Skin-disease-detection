import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

interface User {
  id: string;
  email: string;
  password: string;
  name: string;
}

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    // Basic validation
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const usersFilePath = path.join(process.cwd(), 'data', 'users.json');
    
    // Check if users file exists
    if (!fs.existsSync(usersFilePath)) {
      return NextResponse.json(
        { error: 'No users found. Please sign up first.' },
        { status: 404 }
      );
    }

    // Read existing users
    const fileContent = fs.readFileSync(usersFilePath, 'utf-8');
    const users: User[] = JSON.parse(fileContent);

    // Find user
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { 
        message: 'Login successful',
        user: {
          id: user.id,
          email: user.email,
          name: user.name
        }
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
