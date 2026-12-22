import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { generateRoommateEvent } from './api/roommate.js';

/**
 * Tiny dev-only middleware so POST /api/roommate works locally with `npm run dev`
 * just like Vercel serverless deployment (still reading GEMINI_API_KEY from env only).
 */
function roommateDevApiPlugin() {
  return {
    name: 'roommate-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/roommate', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let rawBody = '';
        req.on('data', (chunk) => {
          rawBody += chunk;
        });
        req.on('end', async () => {
          try {
            const parsed = rawBody ? JSON.parse(rawBody) : {};
            const event = await generateRoommateEvent(parsed);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(event));
          } catch (error) {
            res.statusCode = error.code === 'MISSING_KEY' ? 503 : 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: error.message || 'AI unavailable',
                fallbackRequired: true,
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), roommateDevApiPlugin()],
  server: {
    port: 5173,
    open: false,
  },
});
