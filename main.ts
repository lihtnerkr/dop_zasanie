import readline from 'readline';
import userService from './src/services/userService';
import newsService from './src/services/newsService';
import favoriteService from './src/services/favoriteService';
import prisma from './src/utils/database';
import { NewsWithAuthor } from './src/types';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function mainMenu() {
  console.log('\n=== НОВОСТНОЕ ПРИЛОЖЕНИЕ ===');
  console.log('1. Посмотреть все новости');
  console.log('2. Поиск новостей');
  console.log('3. Топ просматриваемых новостей');
  console.log('4. Новости по категориям'); 
  console.log('5. Войти в систему');
  console.log('6. Зарегистрироваться');
  console.log('7. Выйти');
  
  const choice = await askQuestion('Выберите действие: ');
  
  switch(choice) {
    case '1':
      await showAllNews();
      break;
    case '2':
      await searchNews();
      break;
    case '3':
      await showTopNews();
      break;
    case '4': 
      await showNewsByCategoryMenu();
      break;
    case '5':
      await login();
      break;
    case '6':
      await register();
      break;
    case '7':
      console.log('До свидания!');
      rl.close();
      process.exit(0);
    default:
      console.log('Неверный выбор');
      await mainMenu();
  }
}


async function showNewsByCategoryMenu() {
  console.log('\n=== НОВОСТИ ПО КАТЕГОРИЯМ ===');
  
  try {
    const allNews = await newsService.getAllNews();
    
    if (allNews.length === 0) {
      console.log('Новостей пока нет');
      await returnToAppropriateMenu();
      return;
    }
    
    const categories = [...new Set(allNews.map((news: NewsWithAuthor) => news.category))];
    
    console.log('Доступные категории:');
    categories.forEach((category, index) => {
      const newsCount = allNews.filter((news: NewsWithAuthor) => news.category === category).length;
      console.log(`${index + 1}. ${category} (${newsCount} новостей)`);
    });
    
    console.log(`${categories.length + 1}. Назад`);
    
    const choiceStr = await askQuestion('Выберите категорию: ');
    const choice = parseInt(choiceStr);
    
    if (choice === categories.length + 1) {
      await returnToAppropriateMenu();
    } else if (choice >= 1 && choice <= categories.length) {
      const selectedCategory = categories[choice - 1];
      await showNewsByCategory(selectedCategory);
    } else {
      console.log('❌ Неверный выбор');
      await showNewsByCategoryMenu();
    }
    
  } catch (error: any) {
    console.log('❌ Ошибка:', error.message);
    await returnToAppropriateMenu();
  }
}

async function showNewsByCategory(category: string) {
  console.log(`\n=== КАТЕГОРИИ НОВОСТЕЙ: ${category.toUpperCase()} ===`);
  
  try {
    const news = await newsService.getNewsByCategory(category);
    
    if (news.length === 0) {
      console.log(`Новостей в категории "${category}" пока нет`);
    } else {
      console.log(`📰 Найдено ${news.length} новостей:\n`);
      
      news.forEach((item: NewsWithAuthor, index: number) => {
        console.log(`${index + 1}. ${item.title}`);
        console.log(`   👤 Автор: ${item.author.name || item.author.email}`);
        console.log(`   👁️  Просмотры: ${item.viewsCount}`);
        console.log(`   📅 Дата: ${item.createdAt.toLocaleDateString()}`);
        console.log(`   📝 ${item.content.substring(0, 100)}...`);
        console.log('   ─────────────────────');
      });
      
      console.log('\nДополнительные действия:');
      console.log('1. Просмотреть детали новости');
      if (currentUser) {
        console.log('2. Добавить новость в избранное');
      }
      console.log('3. Вернуться к выбору категорий');
      console.log('4. Главное меню');
      
      const actionChoice = await askQuestion('Выберите действие: ');
      
      switch(actionChoice) {
        case '1':
          await viewNewsFromList(news);
          break;
        case '2':
          if (currentUser) {
            await addToFavoritesFromList(news);
          } else {
            console.log('❌ Для добавления в избранное необходимо войти в систему');
            await showNewsByCategory(category);
          }
          break;
        case '3':
          await showNewsByCategoryMenu();
          break;
        case '4':
          await returnToAppropriateMenu();
          break;
        default:
          console.log('❌ Неверный выбор');
          await showNewsByCategory(category);
      }
    }
    
  } catch (error: any) {
    console.log('❌ Ошибка при получении новостей:', error.message);
    await showNewsByCategoryMenu();
  }
}

async function viewNewsFromList(newsList: NewsWithAuthor[]) {
  console.log('\nВыберите номер новости для просмотра:');
  newsList.forEach((item, index) => {
    console.log(`${index + 1}. ${item.title}`);
  });
  
  const choiceStr = await askQuestion('Номер новости: ');
  const choice = parseInt(choiceStr) - 1;
  
  if (choice >= 0 && choice < newsList.length) {
    const selectedNews = newsList[choice];
    
    if (currentUser) {
      await newsService.incrementViews(selectedNews.id, currentUser.id);
    }
    
    console.log('\n' + '='.repeat(50));
    console.log(selectedNews.title.toUpperCase());
    console.log('='.repeat(50));
    console.log(`🏷️  Категория: ${selectedNews.category}`);
    console.log(`👤 Автор: ${selectedNews.author.name || selectedNews.author.email}`);
    console.log(`📅 Дата: ${selectedNews.createdAt.toLocaleDateString()}`);
    console.log(`👁️  Просмотры: ${selectedNews.viewsCount + (currentUser ? 1 : 0)}`);
    console.log('-'.repeat(50));
    console.log(selectedNews.content);
    console.log('='.repeat(50));
    
    const backChoice = await askQuestion('\n1. Вернуться к списку\n2. Главное меню\nВыберите: ');
    if (backChoice === '1') {
      await showNewsByCategory(selectedNews.category);
    } else {
      await returnToAppropriateMenu();
    }
  } else {
    console.log('❌ Неверный номер');
    await viewNewsFromList(newsList);
  }
}

async function addToFavoritesFromList(newsList: NewsWithAuthor[]) {
  if (!currentUser) {
    console.log('❌ Для добавления в избранное необходимо войти в систему');
    return;
  }
  
  console.log('\nВыберите номер новости для добавления в избранное:');
  newsList.forEach((item, index) => {
    console.log(`${index + 1}. ${item.title}`);
  });
  
  const choiceStr = await askQuestion('Номер новости: ');
  const choice = parseInt(choiceStr) - 1;
  
  if (choice >= 0 && choice < newsList.length) {
    const selectedNews = newsList[choice];
    
    try {
      const isFavorite = await favoriteService.isFavorite(currentUser.id, selectedNews.id);
      
      if (isFavorite) {
        console.log('⚠️  Эта новость уже в вашем избранном');
      } else {
        await favoriteService.addToFavorites(currentUser.id, selectedNews.id);
        console.log('✅ Новость добавлена в избранное!');
      }
    } catch (error: any) {
      console.log('❌ Ошибка при добавлении в избранное:', error.message);
    }
  } else {
    console.log('❌ Неверный номер');
  }
  
  await showNewsByCategoryMenu();
}


async function askQuestion(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

let currentUser: any = null;


async function adminMenu() {
  console.log('\n=== АДМИНИСТРАТОР ===');
  console.log('1. Все новости');
  console.log('2. Поиск новостей');
  console.log('3. Добавить новость');
  console.log('4. Топ новостей');
  console.log('5. Выбрать категорию'); 
  console.log('6. Управление пользователями');
  console.log('7. Мои избранные');
  console.log('8. Выйти из аккаунта');
  
  const choice = await askQuestion('Выберите действие: ');
  
  switch(choice) {
    case '1':
      await showAllNews();
      break;
    case '2':
      await searchNews();
      break;
    case '3':
      await addNews();
      break;
    case '4':
      await showTopNews();
      break;
    case '5': 
      await showNewsByCategoryMenu();
      break;
    case '6':
      await manageUsers();
      break;
    case '7':
      await showFavorites();
      break;
    case '8':
      currentUser = null;
      await mainMenu();
      break;
    default:
      console.log('Неверный выбор');
      await adminMenu();
  }
}

async function userMenu() {
  console.log('\n=== ЛИЧНЫЙ КАБИНЕТ ===');
  console.log('1. Все новости');
  console.log('2. Поиск новостей');
  console.log('3. Топ новостей');
  console.log('4. Новости по категориям'); 
  console.log('5. Мои избранные');
  console.log('6. Добавить в избранное');
  console.log('7. Удалить из избранного');
  console.log('8. Просмотреть новость');
  console.log('9. Выйти из аккаунта');
  
  const choice = await askQuestion('Выберите действие: ');
  
  switch(choice) {
    case '1':
      await showAllNews();
      break;
    case '2':
      await searchNews();
      break;
    case '3':
      await showTopNews();
      break;
    case '4': 
      await showNewsByCategoryMenu();
      break;
    case '5':
      await showFavorites();
      break;
    case '6':
      await addToFavorites();
      break;
    case '7':
      await removeFromFavorites();
      break;
    case '8':
      await viewNews();
      break;
    case '9':
      currentUser = null;
      await mainMenu();
      break;
    default:
      console.log('Неверный выбор');
      await userMenu();
  }
}


async function returnToAppropriateMenu() {
  if (currentUser) {
    if (currentUser.role === "ADMIN") {
      await adminMenu();
    } else {
      await userMenu();
    }
  } else {
    await mainMenu();
  }
}


async function login() {
  console.log('\n=== ВХОД В СИСТЕМУ ===');
  const email = await askQuestion('Email: ');
  const password = await askQuestion('Пароль: ');
  
  try {
    const user = await userService.login(email, password);
    
    if (user) {
      currentUser = user;
      console.log(`✅ Добро пожаловать, ${user.name || user.email}!`);
      console.log(`   Роль: ${user.role === "ADMIN" ? "Администратор" : "Пользователь"}`);
      
      if (user.role === "ADMIN") {
        await adminMenu();
      } else {
        await userMenu();
      }
    } else {
      console.log('❌ Неверный email или пароль');
      await mainMenu();
    }
  } catch (error: any) {
    console.log('❌ Ошибка входа:', error.message);
    await mainMenu();
  }
}

async function register() {
  console.log('\n=== РЕГИСТРАЦИЯ ===');
  
  const email = await askQuestion('Введите email: ');
  const name = await askQuestion('Введите имя: ');
  const password = await askQuestion('Введите пароль: ');
  const confirmPassword = await askQuestion('Повторите пароль: ');
  
  if (password !== confirmPassword) {
    console.log('❌ Пароли не совпадают!');
    await mainMenu();
    return;
  }
  
  if (password.length < 6) {
    console.log('❌ Пароль должен быть не менее 6 символов');
    await mainMenu();
    return;
  }
  
  try {
    const existingUser = await userService.getUserByEmail(email);
    if (existingUser) {
      console.log('❌ Пользователь с таким email уже существует');
      await mainMenu();
      return;
    }
    
    const user = await userService.createUser(email, name, password, "USER");
    
    console.log(`✅ Регистрация успешна!`);
    console.log(`   Добро пожаловать, ${user.name}!`);
    
    currentUser = user;
    await userMenu();
    
  } catch (error: any) {
    console.log('❌ Ошибка регистрации:', error.message);
    await mainMenu();
  }
}

async function manageUsers() {
  console.log('\n=== УПРАВЛЕНИЕ ПОЛЬЗОВАТЕЛЯМИ ===');
  console.log('1. Список всех пользователей');
  console.log('2. Изменить роль пользователя');
  console.log('3. Назад');
  
  const choice = await askQuestion('Выберите действие: ');
  
  switch(choice) {
    case '1':
      await showAllUsers();
      break;
    case '2':
      await changeUserRole();
      break;
    case '3':
      await adminMenu();
      break;
    default:
      console.log('Неверный выбор');
      await manageUsers();
  }
}

async function showAllUsers() {
  console.log('\n=== ВСЕ ПОЛЬЗОВАТЕЛИ ===');
  
  try {
    const users = await userService.getAllUsers();
    
    if (users.length === 0) {
      console.log('Пользователей нет');
    } else {
      users.forEach((user: any, index: number) => {
        console.log(`${index + 1}. ${user.name || user.email}`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Роль: ${user.role === "ADMIN" ? "Администратор" : "Пользователь"}`);
        console.log(`   Зарегистрирован: ${user.createdAt.toLocaleDateString()}`);
        console.log('---');
      });
    }
  } catch (error: any) {
    console.log('Ошибка:', error.message);
  }
  
  await manageUsers();
}

async function changeUserRole() {
  console.log('\n=== ИЗМЕНЕНИЕ РОЛИ ПОЛЬЗОВАТЕЛЯ ===');
  
  try {
    const users = await userService.getAllUsers();
    
    if (users.length === 0) {
      console.log('Пользователей нет');
      await manageUsers();
      return;
    }
    
    users.forEach((user: any, index: number) => {
      console.log(`${index + 1}. ${user.name || user.email} (${user.role})`);
    });
    
    const userIndexStr = await askQuestion('\nВыберите номер пользователя: ');
    const userIndex = parseInt(userIndexStr) - 1;
    
    if (userIndex < 0 || userIndex >= users.length) {
      console.log('Неверный номер пользователя');
      await manageUsers();
      return;
    }
    
    const selectedUser = users[userIndex];
    
    console.log(`\nТекущая роль: ${selectedUser.role}`);
    console.log('1. Сделать администратором');
    console.log('2. Сделать пользователем');
    
    const roleChoice = await askQuestion('Выберите роль: ');
    
    let newRole = selectedUser.role;
    if (roleChoice === '1') {
      newRole = 'ADMIN';
    } else if (roleChoice === '2') {
      newRole = 'USER';
    } else {
      console.log('Неверный выбор');
      await manageUsers();
      return;
    }
    
    await prisma.user.update({
      where: { id: selectedUser.id },
      data: { role: newRole }
    });
    
    console.log(`✅ Роль пользователя ${selectedUser.name || selectedUser.email} изменена на ${newRole}`);
    
  } catch (error: any) {
    console.log('❌ Ошибка:', error.message);
  }
  
  await manageUsers();
}

async function showAllNews() {
  console.log('\n=== ВСЕ НОВОСТИ ===');
  try {
    const news = await newsService.getAllNews();
    
    if (news.length === 0) {
      console.log('Новостей пока нет');
    } else {
      news.forEach((item: NewsWithAuthor, index: number) => {
        console.log(`${index + 1}. ${item.title}`);
        console.log(`   Категория: ${item.category}`);
        console.log(`   Автор: ${item.author.name || item.author.email}`);
        console.log(`   Просмотры: ${item.viewsCount}`);
        console.log(`   Дата: ${item.createdAt.toLocaleDateString()}`);
        console.log('---');
      });
    }
  } catch (error: any) {
    console.log('❌ Ошибка:', error.message);
  }
  
  await returnToAppropriateMenu();
}

async function searchNews() {
  console.log('\n=== ПОИСК НОВОСТЕЙ ===');
  const query = await askQuestion('Введите поисковый запрос: ');
  
  try {
    const results = await newsService.searchNews(query);
    
    if (results.length === 0) {
      console.log('По вашему запросу ничего не найдено');
    } else {
      console.log(`Найдено ${results.length} новостей:`);
      results.forEach((item: NewsWithAuthor, index: number) => {
        console.log(`${index + 1}. ${item.title}`);
        console.log(`   ${item.content.substring(0, 100)}...`);
      });
    }
  } catch (error: any) {
    console.log('❌ Ошибка поиска:', error.message);
  }
  
  await returnToAppropriateMenu();
}

async function addNews() {
  if (!currentUser) {
    console.log('Для добавления новости необходимо войти в систему');
    await mainMenu();
    return;
  }
  
  if (currentUser.role !== "ADMIN") {
    console.log('❌ Только администраторы могут добавлять новости');
    await returnToAppropriateMenu();
    return;
  }
  
  console.log('\n=== ДОБАВЛЕНИЕ НОВОСТИ ===');
  const title = await askQuestion('Заголовок: ');
  const content = await askQuestion('Содержание: ');
  const category = await askQuestion('Категория: ');
  
  try {
    const news = await newsService.createNews(title, content, category, currentUser.id);
    console.log(`✅ Новость "${news.title}" успешно добавлена!`);
  } catch (error: any) {
    console.log('❌ Ошибка при добавлении новости:', error.message);
  }
  
  await adminMenu();
}

async function showTopNews() {
  console.log('\n=== ТОП ПРОСМАТРИВАЕМЫХ НОВОСТЕЙ ✨ ===');
  try {
    const topNews = await newsService.getTopNews(5);
    
    if (topNews.length === 0) {
      console.log('Новостей пока нет');
    } else {
      topNews.forEach((item: any, index: number) => {
        console.log(`${index + 1}. ${item.title}`);
        console.log(`   Автор: ${item.authorName}`);
        console.log(`   Просмотры: ${item.totalViews}`);
        console.log(`   Категория: ${item.category}`);
        console.log('---');
      });
    }
  } catch (error: any) {
    console.log('❌ Ошибка:', error.message);
  }
  
  await returnToAppropriateMenu();
}

async function showFavorites() {
  if (!currentUser) {
    console.log('Для просмотра избранного необходимо войти в систему✨');
    await mainMenu();
    return;
  }
  
  console.log('\n=== ИЗБРАННЫЕ НОВОСТИ ✨ ===');
  
  try {
    const favorites = await favoriteService.getUserFavorites(currentUser.id);
    
    if (favorites.length === 0) {
      console.log('У вас нет избранных новостей✨');
    } else {
      favorites.forEach((fav: any, index: number) => {
        const news = fav.news;
        console.log(`${index + 1}. ${news.title}`);
        console.log(`   ${news.content.substring(0, 100)}...`);
        console.log(`   Добавлено: ${fav.createdAt.toLocaleDateString()}`);
        console.log('---');
      });
    }
  } catch (error: any) {
    console.log('❌ Ошибка:', error.message);
  }
  
  await returnToAppropriateMenu();
}

async function addToFavorites() {
  if (!currentUser) {
    console.log('✨Для добавления в избранное необходимо войти в систему');
    await mainMenu();
    return;
  }
  
  console.log('\n=== ДОБАВЛЕНИЕ В ИЗБРАННОЕ ===');
  
  try {
    const allNews = await newsService.getAllNews();
    
    if (allNews.length === 0) {
      console.log('Новостей пока нет');
      await returnToAppropriateMenu();
      return;
    }
    
    allNews.forEach((item: NewsWithAuthor, index: number) => {
      console.log(`${index + 1}. ${item.title} (${item.category})`);
    });
    const choiceStr = await askQuestion('✨Введите НОМЕР новости для добавления в избранное: ');
    const choice = parseInt(choiceStr) - 1; 
    
    if (isNaN(choice) || choice < 0 || choice >= allNews.length) {
      console.log('❌ Неверный номер');
      await returnToAppropriateMenu();
      return;
    }
    
    const selectedNews = allNews[choice];
    const realNewsId = selectedNews.id;
    
    const isFavorite = await favoriteService.isFavorite(currentUser.id, realNewsId);
    
    if (isFavorite) {
      console.log('⚠️  Эта новость уже в вашем избранном');
    } else {
      await favoriteService.addToFavorites(currentUser.id, realNewsId);
      console.log('✅ Новость добавлена в избранное!');
    }
    
  } catch (error: any) {
    console.log('❌ Ошибка при добавлении в избранное:', error.message);
  }
  
  await returnToAppropriateMenu();
}
async function removeFromFavorites() {
  if (!currentUser) {
    console.log('Для удаления из избранного необходимо войти в систему🔒');
    await mainMenu();
    return;
  }
  
  console.log('\n=== УДАЛЕНИЕ ИЗ ИЗБРАННОГО ===');
  
  try {
    const favorites = await favoriteService.getUserFavorites(currentUser.id);
    
    if (favorites.length === 0) {
      console.log('У вас нет избранных новостей');
      await returnToAppropriateMenu();
      return;
    }
    
    favorites.forEach((fav: any, index: number) => {
      console.log(`${index + 1}. ${fav.news.title}`);
    });
    
    const choiceStr = await askQuestion('Выберите номер новости для удаления: ');
    const choice = parseInt(choiceStr) - 1;
    
    if (choice >= 0 && choice < favorites.length) {
      try {
        await favoriteService.removeFromFavorites(currentUser.id, favorites[choice].news.id);
        console.log('✅ Новость удалена из избранного!');
      } catch (error: any) {
        console.log('❌ Ошибка при удалении:', error.message);
      }
    } else {
      console.log('Неверный выбор');
    }
  } catch (error: any) {
    console.log('❌ Ошибка:', error.message);
  }
  
  await returnToAppropriateMenu();
}

async function viewNews() {
  if (!currentUser) {
    console.log('Для просмотра новости необходимо войти в систему🔒');
    await mainMenu();
    return;
  }
  
  console.log('\n=== ПРОСМОТР НОВОСТИ ===');
  
  try {
    const allNews = await newsService.getAllNews();
    
    if (allNews.length === 0) {
      console.log('Новостей пока нет📂');
      await returnToAppropriateMenu();
      return;
    }
    
    allNews.forEach((item: NewsWithAuthor, index: number) => {
      console.log(`${index + 1}. ${item.title} (${item.category})`);
    });
    
    const choiceStr = await askQuestion('Введите номер новости для просмотра: ');
    const choice = parseInt(choiceStr) - 1;
    
    if (isNaN(choice) || choice < 0 || choice >= allNews.length) {
      console.log('❌ Неверный номер');
      await returnToAppropriateMenu();
      return;
    }
    
    const selectedNews = allNews[choice];
    const realNewsId = selectedNews.id;
    
    await newsService.incrementViews(realNewsId, currentUser.id);
    
    console.log('\n' + '='.repeat(50));
    console.log(selectedNews.title.toUpperCase());
    console.log('='.repeat(50));
    console.log(`🏷️  Категория: ${selectedNews.category}`);
    console.log(`👤 Автор: ${selectedNews.author.name || selectedNews.author.email}`);
    console.log(`📅 Дата: ${selectedNews.createdAt.toLocaleDateString()}`);
    console.log(`👁️  Просмотры: ${selectedNews.viewsCount + 1}`);
    console.log('-'.repeat(50));
    console.log(selectedNews.content); 
    console.log('='.repeat(50));
    
    console.log('\nДополнительные действия:');
    console.log('1. Вернуться к списку новостей 📰');
    console.log('2. Добавить в избранное⭐');
    console.log('3. Главное меню🏠');
    
    const actionChoice = await askQuestion('Выберите действие: ');
    
    switch(actionChoice) {
      case '1':
        await viewNews();
        break;
      case '2':
        try {
          const isFavorite = await favoriteService.isFavorite(currentUser.id, realNewsId);
          if (isFavorite) {
            console.log('⚠️  Эта новость уже в вашем избранном');
          } else {
            await favoriteService.addToFavorites(currentUser.id, realNewsId);
            console.log('✅ Новость добавлена в избранное!');
          }
        } catch (error: any) {
          console.log('❌ Ошибка при добавлении в избранное:', error.message);
        }
        await returnToAppropriateMenu();
        break;
      case '3':
        await returnToAppropriateMenu();
        break;
      default:
        console.log('❌ Неверный выбор');
        await returnToAppropriateMenu();
    }
    
  } catch (error: any) {
    console.log('❌ Ошибка:', error.message);
  }
}

async function initializeApp() {
  console.log(' 📰Добро пожаловать в Новостное приложение!📰');
  console.log('🔓Инициализация...');
  
  try {
    await prisma.$connect();
    console.log('✅ База данных подключена');
    
    const userCount = await prisma.user.count();
    console.log(`✅ В базе ${userCount} пользователей`);
    
    const newsCount = await prisma.news.count();
    console.log(`✅ В базе ${newsCount} новостей`);
    
  } catch (error: any) {
    console.log('⚠️  Внимание:', error.message);
    console.log('Проверьте настройки базы данных.');
  }
  
  console.log('\n');
  mainMenu();
}

initializeApp();

rl.on('close', () => {
  console.log('\nПриложение завершено.');
  process.exit(0);
});