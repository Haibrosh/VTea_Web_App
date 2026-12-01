package com.kiemchung.vtea.application.service;

import com.kiemchung.vtea.domain.dto.request.CreateVoucherRequest;
import com.kiemchung.vtea.domain.dto.request.UpdateVoucherRequest;
import com.kiemchung.vtea.domain.dto.response.ValidateVoucherResponse;
import com.kiemchung.vtea.domain.dto.response.VoucherResponse;
import com.kiemchung.vtea.domain.entity.Voucher;

import java.math.BigDecimal;
import java.util.List;

/**
 * Interface định nghĩa nghiệp vụ quản lý Voucher (CRUD cho Admin)
 * và kiểm tra / tính giảm giá / trừ lượt sử dụng khi thanh toán hóa đơn.
 */
public interface VoucherService {

    List<VoucherResponse> getAllVouchers();

    VoucherResponse getVoucherById(Integer id);

    VoucherResponse createVoucher(CreateVoucherRequest request);

    VoucherResponse updateVoucher(Integer id, UpdateVoucherRequest request);

    void deleteVoucher(Integer id);

    ValidateVoucherResponse validateVoucher(String code, BigDecimal subtotal);

    Voucher validateAndGetVoucher(String code, BigDecimal subtotal);

    BigDecimal calculateDiscount(Voucher voucher, BigDecimal subtotal);

    void consumeVoucherUsage(Integer voucherId);
}
