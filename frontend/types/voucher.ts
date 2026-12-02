export type DiscountType = 'PERCENT' | 'FIXED';

export interface VoucherResponse {
  voucherId: number;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  usageLimit: number | null;
  usedCount: number;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  createdAt: string | null;
}

export interface CreateVoucherRequest {
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  isActive?: boolean;
}

export type UpdateVoucherRequest = Partial<CreateVoucherRequest>;

export interface ValidateVoucherResponse {
  valid: boolean;
  voucherId: number;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  subtotalAfterDiscount: number;
  message: string;
}
