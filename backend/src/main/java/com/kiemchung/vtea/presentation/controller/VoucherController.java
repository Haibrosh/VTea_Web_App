package com.kiemchung.vtea.presentation.controller;

import com.kiemchung.vtea.application.service.VoucherService;
import com.kiemchung.vtea.domain.dto.request.CreateVoucherRequest;
import com.kiemchung.vtea.domain.dto.request.UpdateVoucherRequest;
import com.kiemchung.vtea.domain.dto.response.VoucherResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * Controller xử lý các API quản lý Voucher cho Admin (CRUD)
 * và API kiểm tra & tính giảm giá cho màn hình bán hàng POS.
 */
@RestController
@RequestMapping("/api/vouchers")
public class VoucherController {

    private final VoucherService voucherService;

    public VoucherController(VoucherService voucherService) {
        this.voucherService = voucherService;
    }

    /**
     * API kiểm tra mã giảm giá và tính số tiền được giảm theo subtotal (dành cho STAFF & ADMIN).
     * GET /api/vouchers/validate?code=VTEA10&subtotal=100000
     */
    @GetMapping("/validate")
    public ResponseEntity<?> validateVoucher(
            @RequestParam String code,
            @RequestParam BigDecimal subtotal
    ) {
        try {
            return ResponseEntity.ok(voucherService.validateVoucher(code, subtotal));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * API lấy danh sách toàn bộ voucher (chỉ ADMIN).
     * GET /api/vouchers
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<VoucherResponse>> getAllVouchers() {
        return ResponseEntity.ok(voucherService.getAllVouchers());
    }

    /**
     * API lấy thông tin chi tiết 1 voucher theo ID (chỉ ADMIN).
     * GET /api/vouchers/{id}
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getVoucherById(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(voucherService.getVoucherById(id));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

    /**
     * API tạo mới voucher (chỉ ADMIN).
     * POST /api/vouchers
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createVoucher(@RequestBody CreateVoucherRequest request) {
        try {
            VoucherResponse response = voucherService.createVoucher(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * API cập nhật thông tin voucher (chỉ ADMIN).
     * PUT /api/vouchers/{id}
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateVoucher(@PathVariable Integer id, @RequestBody UpdateVoucherRequest request) {
        try {
            return ResponseEntity.ok(voucherService.updateVoucher(id, request));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * API xóa mềm voucher (chuyển is_active = false, chỉ ADMIN).
     * DELETE /api/vouchers/{id}
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteVoucher(@PathVariable Integer id) {
        try {
            voucherService.deleteVoucher(id);
            return ResponseEntity.ok("Vô hiệu hóa voucher thành công!");
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }
}
