import prisma from '../utils/database';
import { News, NewsWithAuthor, TopNews } from '../types';

class NewsService {
  async createNews(title: string, content: string, category: string, authorId: number): Promise<News> {
    return await prisma.news.create({
      data: {
        title,
        content,
        category,
        authorId,
      }
    });
  }

  async getAllNews(): Promise<NewsWithAuthor[]> {
    const newsList = await prisma.news.findMany({
      include: {
        author: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            createdAt: true,
            updatedAt:true
          },
        },
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return newsList.map(news => ({
      ...news,
      updatedAt: news.updatedAt, 
    })) as NewsWithAuthor[];
  }

  async getNewsById(id: number): Promise<NewsWithAuthor | null> {
    const news = await prisma.news.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            createdAt: true,
            updatedAt:true
          }
        }
      }
    });

    if (!news) return null;
    
    return {
      ...news,
      updatedAt: news.updatedAt, 
    } as NewsWithAuthor;
  }

  async getNewsByCategory(category: string): Promise<NewsWithAuthor[]> {
    const newsList = await prisma.news.findMany({
      where: { category },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            createdAt: true,
            updatedAt:true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return newsList.map(news => ({
      ...news,
      updatedAt: news.updatedAt,
    })) as NewsWithAuthor[];
  }

  async incrementViews(newsId: number, userId: number): Promise<void> {
    await prisma.view.create({
      data: {
        newsId,
        userId
      }
    });

    await prisma.news.update({
      where: { id: newsId },
      data: {
        viewsCount: {
          increment: 1
        }
      }
    });
  }

  async getTopNews(limit: number = 10): Promise<TopNews[]> {
    const topNews = await prisma.news.findMany({
      include: {
        author: {
          select: {
            name: true
          }
        },
        views: true
      },
      orderBy: {
        viewsCount: 'desc'
      },
      take: limit
    });

    return topNews.map((news) => ({
      id: news.id,
      title: news.title,
      content: news.content,
      category: news.category,
      viewsCount: news.viewsCount,
      likesCount: news.likesCount,
      authorId: news.authorId,
      createdAt: news.createdAt,
      updatedAt: news.updatedAt, 
      authorName: news.author.name || 'Неизвестный',
      totalViews: news.views.length
    })) as TopNews[];
  }

  async searchNews(query: string): Promise<NewsWithAuthor[]> {
    const allNews = await prisma.news.findMany({
      include: {
        author: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            createdAt: true,
            updatedAt:true
          }
        }
      }
    });

    const lowerQuery = query.toLowerCase();
    const filteredNews = allNews.filter(news => 
      news.title.toLowerCase().includes(lowerQuery) ||
      news.content.toLowerCase().includes(lowerQuery)
    );

    return filteredNews.map(news => ({
      ...news,
      updatedAt: news.updatedAt,
    })) as NewsWithAuthor[];
  }
}

export default new NewsService();