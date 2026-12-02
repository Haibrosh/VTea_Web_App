import { apiFetch } from '@/lib/api';
import {
  CreateVoucherRequest,
  UpdateVoucherRequest,
  ValidateVoucherResponse,
  VoucherResponse,
} from '@/types/voucher';

export const voucherService = {
  /**
   * Lấy danh sách toàn bộ voucher (chỉ ADMIN): GET /api/vouchers
   */
  async getAllVouchers(): Promise<VoucherResponse[]> {
    const data = await apiFetch<VoucherResponse[]>('/api/vouchers');
    return Array.isArray(data) ? data : [];
  },

  /**
   * Lấy thông tin chi tiết 1 voucher theo ID (chỉ ADMIN): GET /api/vouchers/{id}
   */
  async getVoucherById(id: number | string): Promise<VoucherResponse> {
    return apiFetch<VoucherResponse>(`/api/vouchers/${id}`);
  },

  /**
   * Tạo mới voucher (chỉ ADMIN): POST /api/vouchers
   */
  async createVoucher(payload: CreateVoucherRequest): Promise<VoucherResponse> {
    return apiFetch<VoucherResponse>('/api/vouchers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Cập nhật thông tin voucher (hỗ trợ cập nhật từng phần, chỉ ADMIN): PUT /api/vouchers/{id}
   */
  async updateVoucher(
    id: number | string,
    payload: UpdateVoucherRequest
  ): Promise<VoucherResponse> {
    return apiFetch<VoucherResponse>(`/api/vouchers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Xóa mềm voucher (chuyển isActive = false, chỉ ADMIN): DELETE /api/vouchers/{id}
   */
  async deleteVoucher(id: number | string): Promise<string> {
    return apiFetch<string>(`/api/vouchers/${id}`, {
      method: 'DELETE',
    });
  },

  /**
   * Bật/tắt trạng thái hoạt động của voucher (chỉ ADMIN):
   * Gọi PUT /api/vouchers/{id} với { isActive } do BE hỗ trợ partial update.
   */
  async toggleVoucherActive(
    id: number | string,
    isActive: boolean
  ): Promise<VoucherResponse> {
    return apiFetch<VoucherResponse>(`/api/vouchers/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive }),
    });
  },

  /**
   * Kiểm tra mã giảm giá và tính số tiền được giảm theo subtotal (STAFF & ADMIN):
   * GET /api/vouchers/validate?code=...&subtotal=...
   */
  async validateVoucher(
    code: string,
    subtotal: number
  ): Promise<ValidateVoucherResponse> {
    const query = new URLSearchParams({
      code: code.trim(),
      subtotal: String(subtotal),
    });
    return apiFetch<ValidateVoucherResponse>(
      `/api/vouchers/validate?${query.toString()}`
    );
  },
};
