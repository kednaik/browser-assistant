import express, { Request, Response } from 'express';
import cors from 'cors';
import puppeteer from 'puppeteer';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { tavily } from '@tavily/core';

const app = express();
const port = 3001;

const API_KEY = 'AIzaSyD7zyK3EJNRj2tMf0U9tVLF7F9izSzasAY';
const genAI = new GoogleGenerativeAI(API_KEY);
const tavilyClient = tavily({ apiKey: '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' });

app.use(cors({
  origin: '*',
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  credentials: true,
  optionsSuccessStatus: 204,
}));
app.use(express.json({ limit: '50mb' }));

app.get('/api/greet', (_req: Request, res: Response) => {
  res.json({ message: 'Hello from the Guardian Angel backend!' });
});

app.post('/api/research', async (req: Request, res: Response) => {
  const { query } = req.body;
  console.log('Received query:', query);
  try {
    const searchResponse = await tavilyClient.search(query, { maxResults: 5 });
    console.log('Tavily Search Results:', searchResponse);

    if (searchResponse.results.length === 0) {
      res.status(404).json({ message: 'No relevant search results found.' });
      return;
    }

    const targetUrl = searchResponse.results[0].url;
    let browser;
    try {
      browser = await puppeteer.launch();
      const page = await browser.newPage();
      await page.goto(targetUrl, { waitUntil: 'networkidle2' });

      const screenshot = await page.screenshot({ encoding: 'base64' });

      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = `Explain the process in relation to the query: "${query}"`;
      const imageParts = [
        {
          inlineData: {
            data: screenshot.replace('data:image/png;base64,', ''),
            mimeType: 'image/png',
          },
        },
      ];

      let geminiText = 'No explanation available.';
      try {
        const result = await model.generateContent([prompt, ...imageParts]);
        const geminiResponse = await result.response;
        geminiText = geminiResponse.text();
      } catch (geminiError: unknown) {
        if (geminiError instanceof Error) {
          console.error('Gemini error:', geminiError);
          geminiText = `Error generating explanation: ${geminiError.message}`;
        } else {
          console.error('Unknown Gemini error:', geminiError);
          geminiText = 'An unknown error occurred during Gemini explanation.';
        }
      }

      res.json({
        message: `Research for "${query}" complete. Navigated to ${targetUrl}. Gemini's explanation: ${geminiText}`, 
        screenshot: `data:image/png;base64,${screenshot}`,
        url: targetUrl
      });
    } catch (puppeteerError: unknown) {
      if (puppeteerError instanceof Error) {
        console.error('Puppeteer error:', puppeteerError);
        res.status(500).json({ message: `Error during web navigation: ${puppeteerError.message}` });
      } else {
        res.status(500).json({ message: 'An unknown error occurred during web navigation.' });
      }
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      res.status(500).json({ message: `Error during research: ${error.message}` });
    } else {
      res.status(500).json({ message: 'An unknown error occurred during research.' });
    }
  }
});

app.post('/api/explain', async (req: Request, res: Response) => {
  const { screenshot, query } = req.body;

  if (!screenshot || !query) {
    return res.status(400).json({ message: 'Missing screenshot or query.' });
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = query;
    const imageParts = [
      {
        inlineData: {
          data: screenshot.replace('data:image/png;base64,', ''),
          mimeType: 'image/png',
        },
      },
    ];

    let geminiText = 'No explanation available.';
    try {
      const result = await model.generateContent([prompt, ...imageParts]);
      const response = await result.response;
      geminiText = response.text();
    } catch (geminiError: unknown) {
      if (geminiError instanceof Error) {
        console.error('Gemini error:', geminiError);
        geminiText = `Error generating explanation: ${geminiError.message}`;
      } else {
        console.error('Unknown Gemini error:', geminiError);
        geminiText = 'An unknown error occurred during Gemini explanation.';
      }
    }

    res.json({ message: geminiText });
  } catch (error: unknown) {
    if (error instanceof Error) {
      res.status(500).json({ message: `Error during explanation: ${error.message}` });
    } else {
      res.status(500).json({ message: 'An unknown error occurred during explanation.' });
    }
  }
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
