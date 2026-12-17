import type { RequestHandler } from 'express';
import type { CreateStaffInput, UpdateUserInput, UserQuery } from '@orderhub/shared';
import { currentUser } from '../middleware/auth';
import * as reportService from '../services/report.service';
import * as userService from '../services/user.service';

export const summary: RequestHandler = async (_req, res) => {
  res.json({ data: await reportService.summary() });
};

export const sales: RequestHandler = async (req, res) => {
  const { from, to } = req.query as unknown as { from?: Date; to?: Date };
  res.json({ data: await reportService.salesByDay(from, to) });
};

export const listUsers: RequestHandler = async (req, res) => {
  res.json(await userService.listUsers(currentUser(req), req.query as unknown as UserQuery));
};

export const createStaff: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await userService.createStaff(req.body as CreateStaffInput) });
};

export const updateUser: RequestHandler<{ id: string }> = async (req, res) => {
  res.json({ data: await userService.updateUser(currentUser(req), req.params.id, req.body as UpdateUserInput) });
};
