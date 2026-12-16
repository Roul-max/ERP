import { z } from 'zod';

export const createRoomSchema = z.object({
  name:       z.string().min(1),
  roomNumber: z.string().min(1),
  type:       z.enum(['Boys', 'Girls']),
  capacity:   z.number().int().positive(),
  occupied:   z.number().int().min(0).optional(),
});

export const updateRoomSchema = createRoomSchema.partial();
