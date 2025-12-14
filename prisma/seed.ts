// prisma/seed.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Начало заполнения базы данных...');

  await prisma.view.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.news.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      email: 'admin@news.com',
      name: 'Администратор',
      password: 'admin123',
      role: 'ADMIN'
    }
  });

  const user = await prisma.user.create({
    data: {
      email: 'user@news.com',
      name: 'Обычный пользователь',
      password: 'user123',
      role: 'USER'
    }
  });

  console.log('Пользователи созданы');

  const news1 = await prisma.news.create({
    data: {
      title: 'Новый рекорд температуры в Арктике',
      content: 'Ученые зафиксировали рекордно высокую температуру в Арктике за последние 100 лет...',
      category: 'Наука',
      authorId: admin.id
    }
  });

  const news2 = await prisma.news.create({
    data: {
      title: 'Запуск новой космической миссии',
      content: 'Сегодня состоялся успешный запуск космического аппарата к Марсу...',
      category: 'Космос',
      authorId: admin.id
    }
  });

  const news3 = await prisma.news.create({
    data: {
      title: 'Технологический прорыв в области ИИ',
      content: 'Компания представила новую модель искусственного интеллекта...',
      category: 'Технологии',
      authorId: user.id
    }
  });

  console.log('Новости созданы');

  await prisma.view.createMany({
    data: [
      { userId: admin.id, newsId: news1.id },
      { userId: user.id, newsId: news1.id },
      { userId: admin.id, newsId: news2.id },
    ]
  });

  await prisma.favorite.create({
    data: {
      userId: user.id,
      newsId: news1.id
    }
  });

  console.log('Seed данные успешно созданы!');
}

main()
  .catch((e) => {
    console.error('Ошибка при заполнении базы:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });