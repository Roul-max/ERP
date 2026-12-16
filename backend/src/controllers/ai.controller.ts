import { Request, Response } from 'express';
import OpenAI from 'openai';
import { asyncHandler } from '../utils/asyncHandler';
import { single } from '../utils/respond';
import { getAtRiskStudents, getFeeDefaultRisk, getFullContext } from '../services/ai.service';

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
    const dbContext = await getFullContext();

    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [
        {
          role: 'system',
          content: `You are an AI assistant for a university ERP system. You have access to real live data from the university database.\n\nAlways respond in clean markdown:\n- Use **bold** for names, numbers, and key metrics\n- Use bullet points for lists of students\n- Use ## headers to separate sections for multi-part answers\n- Always include name, department, and the relevant metric (attendance %, score, or pending amount) when listing students\n- Keep answers concise and data-driven\n- If something is not in the data, say so clearly`,
        },
        {
          role: 'user',
          content: `University Data:\n${JSON.stringify(dbContext, null, 2)}\n\nQuestion: ${question}`,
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
