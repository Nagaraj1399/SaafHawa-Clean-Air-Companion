import 'dotenv/config';
import { SERVER_PORT } from './src/constants.ts';
import { createApp } from './src/server/app.ts';

function assertApiKeyConfigured(): void {
  if (process.env.NODE_ENV !== 'test' && !process.env.GEMINI_API_KEY?.trim()) {
    process.stderr.write('Fatal: GEMINI_API_KEY is required to start SaafHawa.\n');
    process.exit(1);
  }
}

async function startServer(): Promise<void> {
  assertApiKeyConfigured();
  const isProd = process.env.NODE_ENV === 'production';
  const app = createApp({ serveStatic: isProd });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(SERVER_PORT, '0.0.0.0');
}

if (process.env.NODE_ENV !== 'test') {
  void startServer();
}
