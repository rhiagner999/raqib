import { config, log } from './config.js';
import { store } from './store.js';
import { startWeb } from './web/server.js';

log('boot', config.demo ? 'no DISCORD_TOKEN — starting in demo mode (dashboard only)' : 'starting bot and dashboard');

let bot = null;
if (!config.demo) {
  try {
    const { startBot } = await import('./bot/index.js');
    bot = await startBot();
  } catch (err) {
    log('bot', `failed to start: ${err.message}`);
  }
}

const server = startWeb(bot);

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    log('boot', `${signal} — flushing store`);
    store.flush();
    server.close();
    if (bot) bot.destroy();
    process.exit(0);
  });
}
