import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as libraryService from '../services/library.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { paginated, single } from '../utils/respond';
import { createBookSchema, updateBookSchema } from '../validators/library.validator';

export const createBook = asyncHandler(async (req: AuthRequest, res: Response) => {
  const body = createBookSchema.safeParse({
    ...req.body,
    quantity:  Number(req.body.quantity),
    available: Number(req.body.available),
  });
  if (!body.success) throw new AppError(body.error.errors[0].message, 400);
  const book = await libraryService.createBook(body.data);
  single(res, book, 201);
});

export const getAllBooks = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await libraryService.getAllBooks(req.query);
  paginated(res, result);
});

export const updateBook = asyncHandler(async (req: AuthRequest, res: Response) => {
  const body = updateBookSchema.safeParse(req.body);
  if (!body.success) throw new AppError(body.error.errors[0].message, 400);
  const book = await libraryService.updateBook(req.params.id, body.data);
  if (!book) throw new AppError('Book not found', 404);
  single(res, book);
});

export const deleteBook = asyncHandler(async (req: AuthRequest, res: Response) => {
  await libraryService.deleteBook(req.params.id);
  res.json({ success: true, message: 'Book removed' });
});
