import type { RequestHandler } from 'express';
import type { LoginInput, SignupInput } from '@orderhub/shared';
import { AUTH_COOKIE, authCookieOptions, signToken } from '../lib/auth';
import { currentUser } from '../middleware/auth';
import * as authService from '../services/auth.service';

export const signup: RequestHandler = async (req, res) => {
  const user = await authService.signup(req.body as SignupInput);
  res.cookie(AUTH_COOKIE, signToken({ sub: user.id, role: user.role }), authCookieOptions());
  res.status(201).json({ data: user });
};

export const login: RequestHandler = async (req, res) => {
  const user = await authService.login(req.body as LoginInput);
  res.cookie(AUTH_COOKIE, signToken({ sub: user.id, role: user.role }), authCookieOptions());
  res.json({ data: user });
};

export const logout: RequestHandler = (_req, res) => {
  const { maxAge: _maxAge, ...options } = authCookieOptions();
  res.clearCookie(AUTH_COOKIE, options);
  res.status(204).end();
};

export const me: RequestHandler = async (req, res) => {
  res.json({ data: await authService.getUser(currentUser(req).id) });
};
