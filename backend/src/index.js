import 'dotenv/config';
import { loadConfig } from './config.js';
import { createApp } from './app.js';

const config = loadConfig();
const { app } = createApp(config);

app.listen(config.port, () => {
  console.log(`uchiddenhorario backend serving SLAY on :${config.port} (anonymous Banner proxy ready)`);
});
