import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client. Credentials stay exclusively on the server.
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_INSTRUCTION = `You are ARYAN AI Assistant, a helpful, concise, privacy-respecting productivity assistant inside the ARYAN AI cross-platform software ecosystem.
Help users with PDF document workflows, spreadsheet/CSV data cleaning and analysis, file organization, note drafting, programming questions, and general productivity.
Keep answers well-structured using clear headings, bullet points, or concise paragraphs. Never ask users for API keys or personal secrets.`;

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Minimal security headers without breaking iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health & capability endpoint (never exposes secrets)
  app.get('/api/health', (_req: Request, res: Response) => {
    const aiConfigured = Boolean(getGeminiClient());
    res.json({
      status: 'ok',
      version: '1.0.0',
      aiAvailable: aiConfigured,
      mode: 'hybrid-local-first',
    });
  });

  // Direct download for the allowlisted ARYAN AI source ZIP (WinRAR compatible)
  app.get('/api/download-source', (_req: Request, res: Response) => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const zipPath = path.resolve(publicDir, 'ARYAN-AI-Source.zip');
    if (!zipPath.startsWith(publicDir + path.sep) || !fs.existsSync(zipPath)) {
      res.status(404).json({
        error: 'Project ZIP archive is not generated yet. Run npm run pack:zip first.',
      });
      return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="ARYAN-AI-Source.zip"');
    res.sendFile(zipPath);
  });

  // Direct download for the pre-built multi-device Web/PWA ZIP bundle
  app.get('/api/download-web-bundle', (_req: Request, res: Response) => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const zipPath = path.resolve(publicDir, 'ARYAN-AI-Web-PWA.zip');
    if (!zipPath.startsWith(publicDir + path.sep) || !fs.existsSync(zipPath)) {
      res.status(404).json({
        error: 'Ready-to-run Web/PWA ZIP bundle is not generated yet.',
      });
      return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="ARYAN-AI-Web-PWA.zip"');
    res.sendFile(zipPath);
  });

  // Server-side proxy for optional Gemini AI Assistant requests
  app.post('/api/assistant', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        prompt?: unknown;
        history?: unknown;
      };

      const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
      if (!prompt || prompt.length > 12000) {
        res.status(400).json({
          error: 'Please enter a valid message (between 1 and 12,000 characters).',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Online AI service is not currently configured on the server. All offline tools (PDF Studio, Data Studio, File Tools, Notes) continue to work normally on your device.',
        });
        return;
      }

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const sanitizedHistory: ChatMessageInput[] = rawHistory
        .slice(-12)
        .filter(
          (item): item is ChatMessageInput =>
            typeof item === 'object' &&
            item !== null &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' &&
            item.content.trim().length > 0 &&
            item.content.length <= 8000
        );

      // Build stateless multi-turn input array for Interactions API
      const inputBlocks =
        sanitizedHistory.length > 0
          ? [
              ...sanitizedHistory.map((msg) => ({
                type: (msg.role === 'user' ? 'user_input' : 'model_output') as
                  | 'user_input'
                  | 'model_output',
                content: [{ type: 'text' as const, text: msg.content }],
              })),
              {
                type: 'user_input' as const,
                content: [{ type: 'text' as const, text: prompt }],
              },
            ]
          : prompt;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputBlocks,
        system_instruction: SYSTEM_INSTRUCTION,
        store: false,
      });

      const replyText = interaction.output_text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: 'The AI service returned an empty response. Please try rephrasing your question.',
        });
        return;
      }

      res.json({
        text: replyText,
        model: 'gemini-helium',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      const statusHint =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;

      if (statusHint === 429) {
        res.status(429).json({
          error: 'AI request quota temporarily reached. Please wait a moment and try again.',
        });
        return;
      }
      if (statusHint === 401 || statusHint === 403) {
        res.status(502).json({
          error:
            'The server AI credentials could not be verified. Check the server secret configuration.',
        });
        return;
      }

      console.error('[ARYAN AI Assistant Error]:', message);
      res.status(502).json({
        error: 'Could not reach the online AI service right now. Please try again shortly.',
      });
    }
  });

  if (isProd) {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ARYAN AI server running at http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
