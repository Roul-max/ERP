import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import * as hostelService from '../services/hostel.service';

export const createRoom = async (req: AuthRequest, res: Response) => {
  try {
    const room = await hostelService.createRoom(req.body);
    res.status(201).json(room);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const getAllRooms = async (_req: AuthRequest, res: Response) => {
  try {
    const rooms = await hostelService.getAllRooms();
    res.json(rooms);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateRoom = async (req: AuthRequest, res: Response) => {
  try {
    const room = await hostelService.updateRoom(req.params.id, req.body);
    res.json(room);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteRoom = async (req: AuthRequest, res: Response) => {
  try {
    await hostelService.deleteRoom(req.params.id);
    res.json({ message: 'Room removed' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};