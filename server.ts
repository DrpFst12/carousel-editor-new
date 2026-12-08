import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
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

function classifyError(err: unknown): {status: number; message: string; code: string} {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message: 'Gemini API key is invalid or unauthorized. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Gemini API quota exceeded. Local deterministic engine remains available.',
    };
  }
  return {
    status: 502,
    code: 'AI_UPSTREAM_ERROR',
    message: raw || 'Failed to reach Gemini API.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '25mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // 1. Content Intelligence & Semantic Slide Segmentation (preserves original copy by default)
  app.post('/api/ai/analyze-copy', async (req, res) => {
    try {
      const {
        rawCopy,
        targetSlideCount,
        autoDetermineCount,
        preserveOriginalCopy = true,
        stylePresetName = 'Swiss Classic',
        seed = 42,
      } = req.body ?? {};

      if (typeof rawCopy !== 'string' || rawCopy.trim().length < 3) {
        return res.status(400).json({error: 'Copywriting input is required.'});
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          code: 'NO_API_KEY',
          error: 'GEMINI_API_KEY is not configured in server environment.',
        });
      }

      const slideCountDirective = autoDetermineCount
        ? 'Determine the optimal slide count between 2 and 20 based on semantic density so no slide is overcrowded.'
        : `Segment into exactly ${Math.max(2, Math.min(20, Number(targetSlideCount) || 6))} slides, and also report recommendedSlideCount if the requested count is too tight for readable editorial typesetting.`;

      const preservationDirective = preserveOriginalCopy
        ? 'CRITICAL RULE: Preserve the user original copywriting verbatim. Do NOT summarize, translate, paraphrase, omit citations, numbers, punctuation, or names. Keep the original language (Indonesian, English, or bilingual) intact.'
        : 'You may lightly structure the copy into crisp editorial headline and body hierarchy while keeping all facts, numbers, and citations intact in the original language.';

      const prompt = `Analyze the following copywriting for a 4:5 portrait Swiss/Modernist editorial carousel (Art direction: ${stylePresetName}).
${slideCountDirective}
${preservationDirective}

Classify each slide's narrative role (cover, intro, statement, explanation, statistic, quotation, comparison, timeline, visual, closing), identify any numeric highlight (e.g. "68%", "01", "1957"), key emphasis words, source/citation, CTA, and recommend a layout archetype from:
["magazine-cover-overlay","editorial-lookbook-spread","cinematic-letterbox","polaroid-gallery-wall","split-diptych-editorial","window-cutout-backdrop","cafe-menu-broadsheet","panoramic-ribbon-story","archival-index-folio","photo-collage-mosaic","type-over-photo-knockout","duotone-poster-bleed","photo-accent-block","contact-sheet","oversized-headline","vertical-kinetic","swiss-two-column","oversized-statistic","editorial-quotation","key-statement"].

Copywriting input:
"""
${rawCopy}
"""`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          seed: Number(seed) || 42,
          systemInstruction:
            'You are a Senior Editorial Creative Director and Information Architect specializing in Swiss International Typographic Style. Return strictly valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: {type: Type.STRING},
              recommendedSlideCount: {type: Type.INTEGER},
              densityWarning: {type: Type.STRING},
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: {type: Type.STRING},
                    contentType: {type: Type.STRING},
                    recommendedArchetype: {type: Type.STRING},
                    alternativeArchetypes: {
                      type: Type.ARRAY,
                      items: {type: Type.STRING},
                    },
                    headline: {type: Type.STRING},
                    subheadline: {type: Type.STRING},
                    body: {type: Type.STRING},
                    caption: {type: Type.STRING},
                    source: {type: Type.STRING},
                    cta: {type: Type.STRING},
                    highlightNumber: {type: Type.STRING},
                    quoteAuthor: {type: Type.STRING},
                    keywords: {
                      type: Type.ARRAY,
                      items: {type: Type.STRING},
                    },
                    visualDensity: {type: Type.STRING},
                    suggestInverted: {type: Type.BOOLEAN},
                  },
                  required: ['role', 'recommendedArchetype', 'headline'],
                },
              },
            },
            required: ['recommendedSlideCount', 'slides'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      const info = classifyError(err);
      return res.status(info.status).json({code: info.code, error: info.message});
    }
  });

  // 2. Reference Interpretation Engine (Multimodal Vision -> Reusable Style Profile)
  app.post('/api/ai/analyze-reference', async (req, res) => {
    try {
      const {images, profileName} = req.body ?? {};
      if (!Array.isArray(images) || images.length === 0) {
        return res.status(400).json({error: 'At least one reference image is required.'});
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          code: 'NO_API_KEY',
          error: 'GEMINI_API_KEY is not configured in server environment.',
        });
      }

      const parts: Array<{inlineData?: {mimeType: string; data: string}; text?: string}> = [];
      for (const img of images.slice(0, 4)) {
        if (typeof img?.base64 === 'string' && typeof img?.mimeType === 'string') {
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64,
            },
          });
        }
      }

      if (parts.length === 0) {
        return res.status(400).json({error: 'Valid base64 image data is required.'});
      }

      parts.push({
        text: `Analyze the visual design principles of these editorial / graphic design reference image(s).
CRITICAL: If any image is a Pinterest screenshot or moodboard collage, identify the actual poster/editorial designs inside and COMPLETELY IGNORE browser UI, search bars, buttons, watermarks, or website chrome.
Extract the underlying compositional principles (NOT copying any specific artwork) into a reusable Style Profile named "${profileName || 'Extracted Reference Profile'}".
Return concrete design parameters, valid HEX colors, grid style, typography direction, and creative slider values (0-100).`,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {parts},
        config: {
          systemInstruction:
            'You are a Swiss Editorial Creative Director analyzing graphic design references for layout architecture, grid geometry, typographic hierarchy, color distribution, negative space, and visual rhythm. Output strict JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {type: Type.STRING},
              artDirectionSummary: {type: Type.STRING},
              detectedDesignCount: {type: Type.INTEGER},
              layoutArchitecture: {type: Type.STRING},
              gridStructure: {type: Type.STRING},
              typographyCharacter: {type: Type.STRING},
              recommendedHeadlineFont: {type: Type.STRING},
              recommendedBodyFont: {type: Type.STRING},
              textAlignment: {type: Type.STRING},
              photographicTreatment: {type: Type.STRING},
              geometricStyle: {type: Type.STRING},
              textureStyle: {type: Type.STRING},
              decorativeGridRecommended: {type: Type.BOOLEAN},
              palette: {
                type: Type.OBJECT,
                properties: {
                  background: {type: Type.STRING},
                  surface: {type: Type.STRING},
                  primaryAccent: {type: Type.STRING},
                  secondaryAccent: {type: Type.STRING},
                  tertiaryAccent: {type: Type.STRING},
                  primaryText: {type: Type.STRING},
                  secondaryText: {type: Type.STRING},
                  mutedText: {type: Type.STRING},
                  border: {type: Type.STRING},
                },
                required: ['background', 'primaryAccent', 'primaryText'],
              },
              creativeControls: {
                type: Type.OBJECT,
                properties: {
                  minimalism: {type: Type.INTEGER},
                  visualDensity: {type: Type.INTEGER},
                  typographyDominance: {type: Type.INTEGER},
                  photographyDominance: {type: Type.INTEGER},
                  compositionAsymmetry: {type: Type.INTEGER},
                  gridRigidity: {type: Type.INTEGER},
                  experimentalTypography: {type: Type.INTEGER},
                  negativeSpace: {type: Type.INTEGER},
                  graphicComplexity: {type: Type.INTEGER},
                  accentColorIntensity: {type: Type.INTEGER},
                  textureIntensity: {type: Type.INTEGER},
                  contrast: {type: Type.INTEGER},
                },
              },
              preferredArchetypes: {
                type: Type.ARRAY,
                items: {type: Type.STRING},
              },
            },
            required: ['name', 'artDirectionSummary', 'palette'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      const info = classifyError(err);
      return res.status(info.status).json({code: info.code, error: info.message});
    }
  });

  // 3. Explicit Optional AI Rewrite (only invoked when user explicitly opts in)
  app.post('/api/ai/rewrite-copy', async (req, res) => {
    try {
      const {headline, subheadline, body, tone = 'Swiss Editorial'} = req.body ?? {};
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          code: 'NO_API_KEY',
          error: 'GEMINI_API_KEY is not configured in server environment.',
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Tighten and refine this slide copywriting for ${tone} editorial clarity in the SAME language as the input. Preserve all factual numbers, names, and citations.
Headline: ${headline || ''}
Subheadline: ${subheadline || ''}
Body: ${body || ''}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {type: Type.STRING},
              subheadline: {type: Type.STRING},
              body: {type: Type.STRING},
            },
            required: ['headline', 'body'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      const info = classifyError(err);
      return res.status(info.status).json({code: info.code, error: info.message});
    }
  });

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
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
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NGAWISM Editorial Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
