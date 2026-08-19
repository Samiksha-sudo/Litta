import './db';  // initialise DB + seed on startup
import { createApp } from './app';

const app = createApp();

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => {
  console.log(`Litta API → http://localhost:${PORT}`);
});
