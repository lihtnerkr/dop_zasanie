import prisma from '../utils/database';
import { User } from '../types';


class UserService {
  async createUser(email: string, name: string, password: string, role: string = "USER"): Promise<User> {
    const user = await prisma.user.create({
      data: {
        email,
        name,
        password,
        role
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt:true
      }
    });
    return {
      ...user,
      updatedAt: user.updatedAt,
    };
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });
  }

  async login(email: string, password: string): Promise<User | null> {
    return await prisma.user.findFirst({
      where: {
        email: email,
        password: password
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt:true
      }
    });
  }

  async getAllUsers(): Promise<User[]> {
    return await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt:true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  async getUserById(id: number): Promise<User | null> {
    return await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt:true
      }
    });
  }
}

export default new UserService();