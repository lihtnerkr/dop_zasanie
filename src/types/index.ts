export interface User {
  id: number;
  email: string;
  name: string | null;
  createdAt: Date;
  updatedAt: Date;
 role: string;
}
export type UserRole = 'USER' | 'ADMIN' | 'EDITOR'; 

export interface News {
  id: number;
  title: string;
  content: string;
  category: string;
  viewsCount: number;
  likesCount: number;
  authorId: number;
  createdAt: Date;
}

export interface NewsWithAuthor extends News {
  author: User;
}

export interface Favorite {
  id: number;
  userId: number;
  newsId: number;
  createdAt: Date;
}

export interface View {
  id: number;
  userId: number;
  newsId: number;
  viewedAt: Date;
}

export interface TopNews extends News {
  authorName: string;
  totalViews: number;
}