import prisma from '../utils/database';
import { Favorite } from '../types';

class FavoriteService {
  async addToFavorites(userId: number, newsId: number): Promise<Favorite> {
    return await prisma.favorite.create({
      data: {
        userId,
        newsId
      }
    });
  }

  async removeFromFavorites(userId: number, newsId: number): Promise<void> {
    await prisma.favorite.deleteMany({
      where: {
        userId,
        newsId
      }
    });
  }

  async getUserFavorites(userId: number) {
    return await prisma.favorite.findMany({
      where: { userId },
      include: {
        news: {
          include: {
            author: {
              select: {
                id: true,
                email: true,
                name: true,
                createdAt: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  async isFavorite(userId: number, newsId: number): Promise<boolean> {
    const favorite = await prisma.favorite.findFirst({
      where: {
        userId,
        newsId
      }
    });
    return !!favorite;
  }
}

export default new FavoriteService();