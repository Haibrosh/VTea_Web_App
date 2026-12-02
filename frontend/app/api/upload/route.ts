import crypto from 'crypto';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/jpg',
  'image/gif',
];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * Chuẩn hóa tên public_id trên Cloudinary (không dấu, không ký tự đặc biệt + timestamp).
 */
function sanitizePublicId(originalName: string): string {
  const extension = path.extname(originalName);
  const baseName = path.basename(originalName, extension);

  const normalized = baseName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const safeBase = normalized || 'product';
  return `${safeBase}-${Date.now()}`;
}

function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string
): string {
  const sortedQuery = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto
    .createHash('sha1')
    .update(`${sortedQuery}${apiSecret}`)
    .digest('hex');
}

export async function POST(request: NextRequest) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();

    if (!cloudName || ((!apiKey || !apiSecret) && !uploadPreset)) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Chưa cấu hình Cloudinary. Cần CLOUDINARY_CLOUD_NAME và (CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET) hoặc CLOUDINARY_UPLOAD_PRESET.',
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'products';

    if (!file) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng chọn file hình ảnh cần tải lên.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Định dạng ảnh không hợp lệ (hỗ trợ JPG, PNG, WEBP, GIF).',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          message: 'Kích thước ảnh vượt quá giới hạn cho phép (tối đa 5MB).',
        },
        { status: 400 }
      );
    }

    const safeFolder = folder === 'toppings' ? 'toppings' : 'products';
    const cloudinaryFolder = `vtea/${safeFolder}`;
    const publicId = sanitizePublicId(file.name);

    const cloudinaryFormData = new FormData();
    cloudinaryFormData.append('file', file);
    cloudinaryFormData.append('folder', cloudinaryFolder);

    if (apiKey && apiSecret) {
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = signCloudinaryParams(
        {
          folder: cloudinaryFolder,
          public_id: publicId,
          timestamp,
        },
        apiSecret
      );
      cloudinaryFormData.append('public_id', publicId);
      cloudinaryFormData.append('api_key', apiKey);
      cloudinaryFormData.append('timestamp', timestamp);
      cloudinaryFormData.append('signature', signature);
    } else if (uploadPreset) {
      cloudinaryFormData.append('upload_preset', uploadPreset);
    }

    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: 'POST',
        body: cloudinaryFormData,
      }
    );

    const uploadResult = (await uploadResponse.json()) as {
      secure_url?: string;
      public_id?: string;
      error?: { message?: string };
    };

    if (!uploadResponse.ok || !uploadResult.secure_url) {
      const reason =
        uploadResult.error?.message || 'Cloudinary không trả về URL ảnh.';
      return NextResponse.json(
        { success: false, message: `Lỗi upload Cloudinary: ${reason}` },
        { status: uploadResponse.status >= 400 ? uploadResponse.status : 500 }
      );
    }

    return NextResponse.json({
      success: true,
      url: uploadResult.secure_url,
      fileName: uploadResult.public_id || publicId,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Lỗi không xác định khi tải ảnh lên Cloudinary.';
    return NextResponse.json(
      { success: false, message: `Lỗi upload: ${message}` },
      { status: 500 }
    );
  }
}
