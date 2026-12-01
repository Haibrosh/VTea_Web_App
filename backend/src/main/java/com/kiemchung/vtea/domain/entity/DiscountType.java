package com.kiemchung.vtea.domain.entity;

/**
 * Loại giảm giá của Voucher:
 * - PERCENT: Giảm theo phần trăm (%) trên tạm tính đơn hàng.
 * - FIXED: Giảm trực tiếp một số tiền cố định (VNĐ).
 */
public enum DiscountType {
    PERCENT,
    FIXED
}
