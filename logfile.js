// Copies everything the bot prints into logs/bot.log, so problems can be checked later.
import fs from 'node:fs';
import path from 'node:path';
import util from 'node:util';

const dir = path.resolve('logs');
fs.mkdirSync(dir, { recursive: true });
const out = fs.createWriteStream(path.join(dir, 'bot.log'), { flags: 'a' });

for (const level of ['log', 'warn', 'error']) {
  const original = console[level].bind(console);
  console[level] = (...args) => {
    original(...args);
    out.write(`${new Date().toISOString()} ${level.toUpperCase()} ${util.format(...args)}\n`);
  };
}
