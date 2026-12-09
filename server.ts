import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_FAST_MODEL = 'gemini-3.1-flash-lite';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 1. Explain Topic (5-bullet exam revision summary + 2 MCQs with answers)
  app.post('/api/explain-topic', async (req, res) => {
    try {
      const { subject, topic, difficulty, examContext } = req.body ?? {};
      if (!topic || typeof topic !== 'string') {
        return res.status(400).json({ error: 'A valid topic string is required.' });
      }

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini API key is not configured in Secrets. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const prompt = `Create a concise B.Tech 1st-year exam revision brief for "${topic}" in "${subject || 'Engineering'}" (Difficulty: ${difficulty || 'Medium'}${examContext ? `, Exam: ${examContext}` : ''}).
Return JSON with: 2-sentence summary, 5 short revisionBullets, 2-4 keyFormulas, 1 examTip, and 2 mcqs (4 options, 0-based correctIndex, 1-sentence explanation).`;

      const response = await ai.models.generateContent({
        model: GEMINI_FAST_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'Return crisp, exam-focused B.Tech engineering notes as strict JSON.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              revisionBullets: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              keyFormulas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              examTip: { type: Type.STRING },
              mcqs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['summary', 'revisionBullets', 'keyFormulas', 'examTip', 'mcqs'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI explanation.';
      console.error('Error in /api/explain-topic:', err);
      return res.status(500).json({ error: message });
    }
  });

  // 2. Parse Syllabus Text into Structured Units & Topics
  app.post('/api/parse-syllabus', async (req, res) => {
    try {
      const { subjectName, rawText } = req.body ?? {};
      if (!rawText || typeof rawText !== 'string' || rawText.trim().length < 10) {
        return res
          .status(400)
          .json({ error: 'Please paste syllabus text (at least 10 characters).' });
      }

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini API key is not configured in Secrets. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const prompt = `Parse this syllabus for "${subjectName || 'Engineering Subject'}" into units and actionable topics (25-60 min each).

${rawText.slice(0, 6000)}`;

      const response = await ai.models.generateContent({
        model: GEMINI_FAST_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'Extract clean units and concise study topics with estimatedMinutes as strict JSON.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              units: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    unitTitle: { type: Type.STRING },
                    topics: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          estimatedMinutes: { type: Type.INTEGER },
                        },
                        required: ['title', 'estimatedMinutes'],
                      },
                    },
                  },
                  required: ['unitTitle', 'topics'],
                },
              },
            },
            required: ['units'],
          },
        },
      });

      const raw = (response.text ?? '{"units":[]}').trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to parse syllabus with Gemini.';
      console.error('Error in /api/parse-syllabus:', err);
      return res.status(500).json({ error: message });
    }
  });

  // 3. Fast Compact 7-Day AI Study Schedule (Breaks & timestamps normalized locally)
  app.post('/api/ai-schedule', async (req, res) => {
    try {
      const { subjects, dailyMinutes, maxSessionMinutes, peakEnergy, todayIdx } = req.body ?? {};
      if (!Array.isArray(subjects) || subjects.length === 0 || !Array.isArray(dailyMinutes)) {
        return res
          .status(400)
          .json({ error: 'Compact subjects and dailyMinutes arrays are required.' });
      }

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini API key is not configured in Secrets. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const prompt = `Assign study blocks across dayIndex 0..6 (Mon..Sun, today=${todayIdx ?? 0}, peakEnergy=${peakEnergy || 'morning'}, maxSession=${maxSessionMinutes || 45}m).
Daily minute caps [Mon..Sun]: ${JSON.stringify(dailyMinutes)}.
Subjects (priority order): ${JSON.stringify(subjects)}
Rules: Output ONLY study/revision blocks (NO breaks, NO timestamps). Do not exceed daily minute caps. Cap durationMinutes <= ${maxSessionMinutes || 45}. Schedule urgent/hard topics earliest with isPeakFocus=true.`;

      const response = await ai.models.generateContent({
        model: GEMINI_FAST_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'Academic scheduler. Return compact JSON with strategySummary (1 short sentence) and blocks array only.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategySummary: { type: Type.STRING },
              blocks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subjectId: { type: Type.STRING },
                    title: { type: Type.STRING },
                    dayIndex: { type: Type.INTEGER },
                    durationMinutes: { type: Type.INTEGER },
                    priorityScore: { type: Type.NUMBER },
                    isPeakFocus: { type: Type.BOOLEAN },
                  },
                  required: [
                    'subjectId',
                    'title',
                    'dayIndex',
                    'durationMinutes',
                    'priorityScore',
                    'isPeakFocus',
                  ],
                },
              },
            },
            required: ['strategySummary', 'blocks'],
          },
        },
      });

      const raw = (response.text ?? '{"blocks":[]}').trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI schedule.';
      console.error('Error in /api/ai-schedule:', err);
      return res.status(500).json({ error: message });
    }
  });

  // 4. Fast Compact Replan for Missed Tasks (Breaks & timestamps normalized locally)
  app.post('/api/replan-missed', async (req, res) => {
    try {
      const { missedBlocks, daySpareMinutes, peakEnergy, todayIdx } = req.body ?? {};
      if (!Array.isArray(missedBlocks) || missedBlocks.length === 0) {
        return res.status(400).json({ error: 'missedBlocks array is required.' });
      }

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini API key is not configured in Secrets. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const prompt = `Reschedule missed blocks from todayIdx=${todayIdx ?? 0} to other days 0..6 (prefer after todayIdx) without exceeding spare minutes per day.
Peak energy: ${peakEnergy || 'morning'}.
Day spare minutes [Mon..Sun]: ${JSON.stringify(daySpareMinutes)}
Missed blocks: ${JSON.stringify(missedBlocks)}`;

      const response = await ai.models.generateContent({
        model: GEMINI_FAST_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'Redistribute missed study blocks into spare day capacity. Return compact JSON only.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryMessage: { type: Type.STRING },
              redistributedBlocks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    blockId: { type: Type.STRING },
                    newDayIndex: { type: Type.INTEGER },
                    isPeakFocus: { type: Type.BOOLEAN },
                  },
                  required: ['blockId', 'newDayIndex', 'isPeakFocus'],
                },
              },
            },
            required: ['summaryMessage', 'redistributedBlocks'],
          },
        },
      });

      const raw = (response.text ?? '{"redistributedBlocks":[]}').trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to replan missed tasks.';
      console.error('Error in /api/replan-missed:', err);
      return res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyPilot AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
