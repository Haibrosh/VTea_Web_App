package com.kiemchung.vtea.application.service.impl;

import com.kiemchung.vtea.application.service.VoucherService;
import com.kiemchung.vtea.domain.dto.request.CreateVoucherRequest;
import com.kiemchung.vtea.domain.dto.request.UpdateVoucherRequest;
import com.kiemchung.vtea.domain.dto.response.ValidateVoucherResponse;
import com.kiemchung.vtea.domain.dto.response.VoucherResponse;
import com.kiemchung.vtea.domain.entity.DiscountType;
import com.kiemchung.vtea.domain.entity.Voucher;
import com.kiemchung.vtea.domain.repository.VoucherRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

/**
 * Thực thi nghiệp vụ quản lý Voucher (CRUD, xóa mềm) và áp mã giảm giá cho đơn hàng.
 */
@Service
public class VoucherServiceImpl implements VoucherService {

    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");
    private static final int MAX_CODE_LENGTH = 50;

    private final VoucherRepository voucherRepository;

    public VoucherServiceImpl(VoucherRepository voucherRepository) {
        this.voucherRepository = voucherRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<VoucherResponse> getAllVouchers() {
        return voucherRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public VoucherResponse getVoucherById(Integer id) {
        Voucher voucher = findByIdOrThrow(id);
        return mapToResponse(voucher);
    }

    @Override
    @Transactional
    public VoucherResponse createVoucher(CreateVoucherRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Dữ liệu voucher không được để trống!");
        }

        String normalizedCode = normalizeAndValidateCode(request.getCode());
        if (voucherRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new IllegalArgumentException("Mã voucher '" + normalizedCode + "' đã tồn tại!");
        }

        Voucher voucher = new Voucher();
        voucher.setCode(normalizedCode);
        voucher.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        voucher.setDiscountType(request.getDiscountType());
        voucher.setDiscountValue(request.getDiscountValue());
        voucher.setMinOrderAmount(request.getMinOrderAmount() != null ? request.getMinOrderAmount() : BigDecimal.ZERO);
        voucher.setMaxDiscountAmount(request.getMaxDiscountAmount());
        voucher.setUsageLimit(request.getUsageLimit());
        voucher.setUsedCount(0);
        voucher.setStartDate(request.getStartDate());
        voucher.setEndDate(request.getEndDate());
        voucher.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);
        voucher.setCreatedAt(LocalDateTime.now());

        validateVoucherConstraints(voucher);

        Voucher saved = voucherRepository.save(voucher);
        return mapToResponse(saved);
    }

    @Override
    @Transactional
    public VoucherResponse updateVoucher(Integer id, UpdateVoucherRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Dữ liệu cập nhật voucher không được để trống!");
        }

        Voucher voucher = findByIdOrThrow(id);

        if (request.getCode() != null) {
            String normalizedCode = normalizeAndValidateCode(request.getCode());
            if (!normalizedCode.equalsIgnoreCase(voucher.getCode())
                    && voucherRepository.existsByCodeIgnoreCase(normalizedCode)) {
                throw new IllegalArgumentException("Mã voucher '" + normalizedCode + "' đã tồn tại!");
            }
            voucher.setCode(normalizedCode);
        }

        if (request.getDescription() != null) {
            voucher.setDescription(request.getDescription().trim());
        }
        if (request.getDiscountType() != null) {
            voucher.setDiscountType(request.getDiscountType());
        }
        if (request.getDiscountValue() != null) {
            voucher.setDiscountValue(request.getDiscountValue());
        }
        if (request.getMinOrderAmount() != null) {
            voucher.setMinOrderAmount(request.getMinOrderAmount());
        }
        if (request.getMaxDiscountAmount() != null) {
            voucher.setMaxDiscountAmount(request.getMaxDiscountAmount());
        }
        if (request.getUsageLimit() != null) {
            voucher.setUsageLimit(request.getUsageLimit());
        }
        if (request.getStartDate() != null) {
            voucher.setStartDate(request.getStartDate());
        }
        if (request.getEndDate() != null) {
            voucher.setEndDate(request.getEndDate());
        }
        if (request.getIsActive() != null) {
            voucher.setIsActive(request.getIsActive());
        }

        validateVoucherConstraints(voucher);

        Voucher updated = voucherRepository.save(voucher);
        return mapToResponse(updated);
    }

    @Override
    @Transactional
    public void deleteVoucher(Integer id) {
        Voucher voucher = findByIdOrThrow(id);
        voucher.setIsActive(false);
        voucherRepository.save(voucher);
    }

    @Override
    @Transactional(readOnly = true)
    public ValidateVoucherResponse validateVoucher(String code, BigDecimal subtotal) {
        Voucher voucher = validateAndGetVoucher(code, subtotal);
        BigDecimal discountAmount = calculateDiscount(voucher, subtotal);
        BigDecimal subtotalAfterDiscount = subtotal.subtract(discountAmount).max(BigDecimal.ZERO);

        ValidateVoucherResponse response = new ValidateVoucherResponse();
        response.setValid(true);
        response.setVoucherId(voucher.getVoucherId());
        response.setCode(voucher.getCode());
        response.setDescription(voucher.getDescription());
        response.setDiscountType(voucher.getDiscountType());
        response.setDiscountValue(voucher.getDiscountValue());
        response.setDiscountAmount(discountAmount);
        response.setSubtotalAfterDiscount(subtotalAfterDiscount);
        response.setMessage("Áp dụng mã giảm giá thành công!");
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public Voucher validateAndGetVoucher(String code, BigDecimal subtotal) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Vui lòng nhập mã giảm giá!");
        }
        if (subtotal == null || subtotal.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Giá trị tạm tính đơn hàng không hợp lệ!");
        }

        String normalizedCode = code.trim();
        Voucher voucher = voucherRepository.findByCodeIgnoreCase(normalizedCode)
                .orElseThrow(() -> new IllegalArgumentException("Mã giảm giá '" + normalizedCode + "' không tồn tại!"));

        if (!Boolean.TRUE.equals(voucher.getIsActive())) {
            throw new IllegalArgumentException("Mã giảm giá '" + voucher.getCode() + "' hiện đã ngừng hoạt động!");
        }

        LocalDateTime now = LocalDateTime.now();
        if (voucher.getStartDate() != null && now.isBefore(voucher.getStartDate())) {
            throw new IllegalArgumentException("Mã giảm giá '" + voucher.getCode() + "' chưa đến thời gian áp dụng!");
        }
        if (voucher.getEndDate() != null && now.isAfter(voucher.getEndDate())) {
            throw new IllegalArgumentException("Mã giảm giá '" + voucher.getCode() + "' đã hết hạn sử dụng!");
        }

        int usedCount = voucher.getUsedCount() == null ? 0 : voucher.getUsedCount();
        if (voucher.getUsageLimit() != null && usedCount >= voucher.getUsageLimit()) {
            throw new IllegalArgumentException("Mã giảm giá '" + voucher.getCode() + "' đã hết lượt sử dụng!");
        }

        BigDecimal minOrderAmount = voucher.getMinOrderAmount() == null ? BigDecimal.ZERO : voucher.getMinOrderAmount();
        if (subtotal.compareTo(minOrderAmount) < 0) {
            throw new IllegalArgumentException(
                    "Đơn hàng cần tối thiểu " + minOrderAmount.stripTrailingZeros().toPlainString()
                            + "đ để áp dụng mã '" + voucher.getCode() + "'!"
            );
        }

        return voucher;
    }

    @Override
    public BigDecimal calculateDiscount(Voucher voucher, BigDecimal subtotal) {
        if (voucher == null || subtotal == null || subtotal.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }

        BigDecimal discount;
        if (voucher.getDiscountType() == DiscountType.PERCENT) {
            discount = subtotal.multiply(voucher.getDiscountValue())
                    .divide(ONE_HUNDRED, 0, RoundingMode.HALF_UP);
            if (voucher.getMaxDiscountAmount() != null
                    && discount.compareTo(voucher.getMaxDiscountAmount()) > 0) {
                discount = voucher.getMaxDiscountAmount();
            }
        } else {
            discount = voucher.getDiscountValue();
        }

        if (discount.compareTo(subtotal) > 0) {
            discount = subtotal;
        }
        if (discount.compareTo(BigDecimal.ZERO) < 0) {
            discount = BigDecimal.ZERO;
        }
        return discount;
    }

    @Override
    @Transactional
    public void consumeVoucherUsage(Integer voucherId) {
        int updated = voucherRepository.incrementUsedCountIfAvailable(voucherId);
        if (updated == 0) {
            throw new IllegalArgumentException("Mã giảm giá đã hết lượt sử dụng hoặc đã ngừng hoạt động!");
        }
    }

    // ===================== Helpers =====================

    private Voucher findByIdOrThrow(Integer id) {
        return voucherRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy voucher với ID: " + id));
    }

    private String normalizeAndValidateCode(String code) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Mã voucher không được để trống!");
        }
        String normalized = code.trim().toUpperCase();
        if (normalized.length() > MAX_CODE_LENGTH) {
            throw new IllegalArgumentException("Mã voucher không được vượt quá " + MAX_CODE_LENGTH + " ký tự!");
        }
        return normalized;
    }

    private void validateVoucherConstraints(Voucher voucher) {
        if (voucher.getDiscountType() == null) {
            throw new IllegalArgumentException("Loại giảm giá (PERCENT hoặc FIXED) không được để trống!");
        }
        if (voucher.getDiscountValue() == null || voucher.getDiscountValue().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Giá trị giảm giá phải lớn hơn 0!");
        }
        if (voucher.getDiscountType() == DiscountType.PERCENT
                && voucher.getDiscountValue().compareTo(ONE_HUNDRED) > 0) {
            throw new IllegalArgumentException("Phần trăm giảm giá không được vượt quá 100%!");
        }
        if (voucher.getMinOrderAmount() != null && voucher.getMinOrderAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Giá trị đơn hàng tối thiểu không được âm!");
        }
        if (voucher.getMaxDiscountAmount() != null
                && voucher.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Mức giảm tối đa phải lớn hơn 0!");
        }
        int usedCount = voucher.getUsedCount() == null ? 0 : voucher.getUsedCount();
        if (voucher.getUsageLimit() != null) {
            if (voucher.getUsageLimit() <= 0) {
                throw new IllegalArgumentException("Giới hạn lượt sử dụng phải lớn hơn 0!");
            }
            if (voucher.getUsageLimit() < usedCount) {
                throw new IllegalArgumentException(
                        "Giới hạn lượt sử dụng không được nhỏ hơn số lượt đã dùng (" + usedCount + ")!"
                );
            }
        }
        if (voucher.getStartDate() != null && voucher.getEndDate() != null
                && voucher.getEndDate().isBefore(voucher.getStartDate())) {
            throw new IllegalArgumentException("Ngày kết thúc không được nhỏ hơn ngày bắt đầu!");
        }
    }

    private VoucherResponse mapToResponse(Voucher voucher) {
        VoucherResponse response = new VoucherResponse();
        response.setVoucherId(voucher.getVoucherId());
        response.setCode(voucher.getCode());
        response.setDescription(voucher.getDescription());
        response.setDiscountType(voucher.getDiscountType());
        response.setDiscountValue(voucher.getDiscountValue());
        response.setMinOrderAmount(voucher.getMinOrderAmount());
        response.setMaxDiscountAmount(voucher.getMaxDiscountAmount());
        response.setUsageLimit(voucher.getUsageLimit());
        response.setUsedCount(voucher.getUsedCount());
        response.setStartDate(voucher.getStartDate());
        response.setEndDate(voucher.getEndDate());
        response.setIsActive(voucher.getIsActive());
        response.setCreatedAt(voucher.getCreatedAt());
        return response;
    }
}
