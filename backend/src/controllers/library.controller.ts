import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as libraryService from '../services/library.service';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

export const createBook = asyncHandler(async (req: AuthRequest, res: Response) => {
  const book = await libraryService.createBook(req.body);
  res.status(201).json(book);
});

export const getAllBooks = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await libraryService.getAllBooks(req.query);
  res.json(result);
});

export const updateBook = asyncHandler(async (req: AuthRequest, res: Response) => {
  const book = await libraryService.updateBook(req.params.id, req.body);
  if (!book) throw new AppError('Book not found', 404);
  res.json(book);
});

export const deleteBook = asyncHandler(async (req: AuthRequest, res: Response) => {
  await libraryService.deleteBook(req.params.id);
  res.json({ message: 'Book removed' });
});
