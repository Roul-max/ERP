import { Request, Response } from 'express';
import OpenAI from 'openai';
import { asyncHandler } from '../utils/asyncHandler';
import { single } from '../utils/respond';
import { getAtRiskStudents, getFeeDefaultRisk } from '../services/ai.service';

export const atRiskStudents = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getAtRiskStudents();
  single(res, { students: data, count: data.length });
});

export const feeDefaultRisk = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getFeeDefaultRisk();
  single(res, { students: data, count: data.length });
});

export const askAI = asyncHandler(async (req: Request, res: Response) => {
  const { question, context } = req.body as { question: string; context?: object };
  if (!question?.trim()) {
    return res.status(400).json({ success: false, message: 'question is required' });
  }

  if (!process.env.GROQ_API_KEY) {
    return single(res, {
      answer: `AI assistant is not configured yet. Add GROQ_API_KEY to your environment variables to enable this feature.`,
    });
  }

  const groq = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: 'https://api.groq.com/openai/v1',
  });

  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'You are a university ERP assistant. Answer concisely based only on the provided data. If the data does not contain enough information, say so.',
        },
        {
          role: 'user',
          content: `Data:\n${JSON.stringify(context ?? {}, null, 2)}\n\nQuestion: ${question}`,
        },
      ],
    });

    const answer = completion.choices[0]?.message?.content ?? 'No response from AI.';
    single(res, { answer });
  } catch (err: any) {
    const message = err?.message ?? 'Groq API error';
    const status = err?.status ?? err?.response?.status ?? 500;
    res.status(status).json({ success: false, message });
  }
});
