import type { RequestHandler } from 'express';
import { isStaffRole, type CreateProductInput, type ProductQuery, type UpdateProductInput } from '@orderhub/shared';
import { AppError } from '../lib/AppError';
import { looksLikeImage, saveImage } from '../lib/storage';
import { currentUser } from '../middleware/auth';
import { listCategories } from '../services/category.service';
import * as productService from '../services/product.service';

type IdParams = { id: string };

export const list: RequestHandler = async (req, res) => {
  const query = req.query as unknown as ProductQuery;
  res.json(await productService.listProducts(query, isStaffRole(req.user?.role)));
};

export const get: RequestHandler<IdParams> = async (req, res) => {
  res.json({ data: await productService.getProduct(req.params.id, isStaffRole(req.user?.role)) });
};

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await productService.createProduct(req.body as CreateProductInput) });
};

export const update: RequestHandler<IdParams> = async (req, res) => {
  const actor = currentUser(req);
  res.json({ data: await productService.updateProduct(req.params.id, req.body as UpdateProductInput, actor.role) });
};

export const remove: RequestHandler<IdParams> = async (req, res) => {
  await productService.deleteProduct(req.params.id);
  res.status(204).end();
};

export const uploadImage: RequestHandler<IdParams> = async (req, res) => {
  const file = req.file;
  if (!file) throw AppError.badRequest('Attach an image in the "image" field', undefined, 'UPLOAD_ERROR');
  if (!looksLikeImage(file.buffer)) throw AppError.badRequest('File is not a valid image', undefined, 'UPLOAD_ERROR');
  const url = await saveImage(file);
  res.json({ data: await productService.setProductImage(req.params.id, url) });
};

export const categories: RequestHandler = async (_req, res) => {
  res.json({ data: await listCategories() });
};
