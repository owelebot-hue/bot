import { Telegraf, Markup } from 'telegraf';
import dotenv from 'dotenv';

dotenv.config();

const bot = new Telegraf(process.env.BOT_TOKEN);

// Защита от спама
const userRequests = new Map();
const SPAM_THRESHOLD = 6; // максимум подряд
const SPAM_INTERVAL = 2000; // если быстрее 2 секунд - считается спамом
const BLOCK_DURATION = 15000; // блокировка на 15 секунд

function checkSpam(userId, buttonType) {
  const now = Date.now();
  const userKey = `${userId}_${buttonType}`;
  const userHistory = userRequests.get(userKey) || { count: 0, lastTime: 0, blockedUntil: 0 };

  // Проверка блокировки
  if (userHistory.blockedUntil > now) {
    const remainingTime = Math.ceil((userHistory.blockedUntil - now) / 1000);
    return { allowed: false, remainingTime };
  }

  const timeSinceLastClick = now - userHistory.lastTime;

  // Если прошло больше 2 секунд - сбрасываем счетчик
  if (timeSinceLastClick > SPAM_INTERVAL) {
    userHistory.count = 1;
    userHistory.lastTime = now;
    userRequests.set(userKey, userHistory);
    return { allowed: true };
  }

  // Если быстрый клик - увеличиваем счетчик
  userHistory.count++;
  userHistory.lastTime = now;

  // Если превысили лимит - блокируем
  if (userHistory.count > SPAM_THRESHOLD) {
    userHistory.blockedUntil = now + BLOCK_DURATION;
    userRequests.set(userKey, userHistory);
    return { allowed: false, remainingTime: BLOCK_DURATION / 1000 };
  }

  userRequests.set(userKey, userHistory);
  return { allowed: true };
}

const mainMenu = Markup.keyboard([
  ['📱 Telegram канал', '📸 Instagram'],
  ['🎵 TikTok']
]).resize();

bot.start((ctx) => {
  ctx.reply(
    '👋 Привет! Выбери соцсеть, чтобы получить ссылку:',
    mainMenu
  );
});

bot.hears('📱 Telegram канал', (ctx) => {
  const spamCheck = checkSpam(ctx.from.id, 'telegram');
  if (!spamCheck.allowed) {
    return ctx.reply(`⛔️ Не спамь! Подожди ${spamCheck.remainingTime} секунд.`);
  }
  ctx.reply(`📱 Мой Telegram канал:\n${process.env.TELEGRAM_CHANNEL}`);
});

bot.hears('📸 Instagram', (ctx) => {
  const spamCheck = checkSpam(ctx.from.id, 'instagram');
  if (!spamCheck.allowed) {
    return ctx.reply(`⛔️ Не спамь! Подожди ${spamCheck.remainingTime} секунд.`);
  }
  ctx.reply(`📸 Мой Instagram:\n${process.env.INSTAGRAM}`);
});

bot.hears('🎵 TikTok', (ctx) => {
  const spamCheck = checkSpam(ctx.from.id, 'tiktok');
  if (!spamCheck.allowed) {
    return ctx.reply(`⛔️ Не спамь! Подожди ${spamCheck.remainingTime} секунд.`);
  }
  ctx.reply(`🎵 Мой TikTok:\n${process.env.TIKTOK}`);
});

bot.launch();

console.log('🤖 Бот запущен!');

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
