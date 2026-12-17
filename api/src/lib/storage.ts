import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { cloudinaryEnabled, env } from '../config/env';

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export const uploadDir = path.resolve(process.cwd(), env.UPLOAD_DIR);

if (cloudinaryEnabled()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/** Stores an image in Cloudinary if configured, otherwise on local disk served from /uploads. */
export async function saveImage(file: { buffer: Buffer; mimetype: string }): Promise<string> {
  if (cloudinaryEnabled()) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'orderhub/products', resource_type: 'image' },
        (err, result) => (err || !result ? reject(err ?? new Error('Upload failed')) : resolve(result.secure_url)),
      );
      stream.end(file.buffer);
    });
  }
  const ext = ALLOWED_IMAGE_TYPES[file.mimetype] ?? '.img';
  const name = `${crypto.randomUUID()}${ext}`;
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, name), file.buffer);
  return `${env.API_URL}/uploads/${name}`;
}

/** Checks the file's first bytes so a renamed .exe can't pass as an image. */
export function looksLikeImage(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  const hex = buffer.subarray(0, 12).toString('hex');
  return (
    hex.startsWith('ffd8ff') || // jpeg
    hex.startsWith('89504e47') || // png
    hex.startsWith('47494638') || // gif
    (hex.startsWith('52494646') && buffer.subarray(8, 12).toString('ascii') === 'WEBP')
  );
}
