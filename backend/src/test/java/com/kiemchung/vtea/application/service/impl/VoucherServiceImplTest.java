package com.kiemchung.vtea.application.service.impl;

import com.kiemchung.vtea.domain.dto.request.CreateVoucherRequest;
import com.kiemchung.vtea.domain.dto.request.UpdateVoucherRequest;
import com.kiemchung.vtea.domain.dto.response.ValidateVoucherResponse;
import com.kiemchung.vtea.domain.dto.response.VoucherResponse;
import com.kiemchung.vtea.domain.entity.DiscountType;
import com.kiemchung.vtea.domain.entity.Voucher;
import com.kiemchung.vtea.domain.repository.VoucherRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit test cho VoucherServiceImpl (CRUD Voucher, xóa mềm, validate, tính giảm giá và trừ lượt dùng).
 */
@ExtendWith(MockitoExtension.class)
class VoucherServiceImplTest {

    @Mock
    private VoucherRepository voucherRepository;

    @InjectMocks
    private VoucherServiceImpl voucherService;

    private Voucher percentVoucher;
    private Voucher fixedVoucher;
    private CreateVoucherRequest createRequest;

    @BeforeEach
    void setUp() {
        LocalDateTime now = LocalDateTime.now();

        percentVoucher = new Voucher();
        percentVoucher.setVoucherId(1);
        percentVoucher.setCode("VTEA10");
        percentVoucher.setDescription("Giảm 10% tối đa 30.000đ");
        percentVoucher.setDiscountType(DiscountType.PERCENT);
        percentVoucher.setDiscountValue(new BigDecimal("10"));
        percentVoucher.setMinOrderAmount(new BigDecimal("50000"));
        percentVoucher.setMaxDiscountAmount(new BigDecimal("30000"));
        percentVoucher.setUsageLimit(100);
        percentVoucher.setUsedCount(10);
        percentVoucher.setStartDate(now.minusDays(5));
        percentVoucher.setEndDate(now.plusDays(30));
        percentVoucher.setIsActive(true);
        percentVoucher.setCreatedAt(now.minusDays(5));

        fixedVoucher = new Voucher();
        fixedVoucher.setVoucherId(2);
        fixedVoucher.setCode("GIAM15K");
        fixedVoucher.setDescription("Giảm trực tiếp 15.000đ");
        fixedVoucher.setDiscountType(DiscountType.FIXED);
        fixedVoucher.setDiscountValue(new BigDecimal("15000"));
        fixedVoucher.setMinOrderAmount(new BigDecimal("30000"));
        fixedVoucher.setMaxDiscountAmount(null);
        fixedVoucher.setUsageLimit(null);
        fixedVoucher.setUsedCount(0);
        fixedVoucher.setStartDate(null);
        fixedVoucher.setEndDate(null);
        fixedVoucher.setIsActive(true);
        fixedVoucher.setCreatedAt(now.minusDays(2));

        createRequest = new CreateVoucherRequest();
        createRequest.setCode("  vtea20  ");
        createRequest.setDescription("  Giảm 20%  ");
        createRequest.setDiscountType(DiscountType.PERCENT);
        createRequest.setDiscountValue(new BigDecimal("20"));
        createRequest.setMinOrderAmount(new BigDecimal("50000"));
        createRequest.setMaxDiscountAmount(new BigDecimal("40000"));
        createRequest.setUsageLimit(50);
        createRequest.setStartDate(now.minusDays(1));
        createRequest.setEndDate(now.plusDays(10));
        createRequest.setIsActive(true);
    }

    // ===================== CRUD Tests =====================

    @Test
    void getAllVouchers_ReturnsMappedList() {
        when(voucherRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(percentVoucher, fixedVoucher));

        List<VoucherResponse> result = voucherService.getAllVouchers();

        assertEquals(2, result.size());
        assertEquals("VTEA10", result.get(0).getCode());
        assertEquals("GIAM15K", result.get(1).getCode());
        verify(voucherRepository, times(1)).findAllByOrderByCreatedAtDesc();
    }

    @Test
    void getVoucherById_Success() {
        when(voucherRepository.findById(1)).thenReturn(Optional.of(percentVoucher));

        VoucherResponse res = voucherService.getVoucherById(1);

        assertEquals(1, res.getVoucherId());
        assertEquals("VTEA10", res.getCode());
        assertEquals(DiscountType.PERCENT, res.getDiscountType());
        assertEquals(new BigDecimal("10"), res.getDiscountValue());
    }

    @Test
    void getVoucherById_NotFound_ThrowsNoSuchElementException() {
        when(voucherRepository.findById(999)).thenReturn(Optional.empty());

        NoSuchElementException ex = assertThrows(NoSuchElementException.class,
                () -> voucherService.getVoucherById(999));
        assertTrue(ex.getMessage().contains("999"));
    }

    @Test
    void createVoucher_Success_NormalizesCodeAndDefaults() {
        createRequest.setMinOrderAmount(null);
        createRequest.setIsActive(null);
        createRequest.setDescription(null);

        when(voucherRepository.existsByCodeIgnoreCase("VTEA20")).thenReturn(false);
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> {
            Voucher v = inv.getArgument(0);
            v.setVoucherId(10);
            return v;
        });

        VoucherResponse res = voucherService.createVoucher(createRequest);

        assertEquals(10, res.getVoucherId());
        assertEquals("VTEA20", res.getCode());
        assertEquals(BigDecimal.ZERO, res.getMinOrderAmount());
        assertEquals(0, res.getUsedCount());
        assertTrue(res.getIsActive());
        assertNotNull(res.getCreatedAt());
    }

    @Test
    void createVoucher_NullRequest_Throws() {
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(null));
        verifyNoInteractions(voucherRepository);
    }

    @Test
    void createVoucher_BlankOrTooLongCode_Throws() {
        createRequest.setCode("   ");
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));

        createRequest.setCode(null);
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));

        createRequest.setCode("A".repeat(51));
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));
    }

    @Test
    void createVoucher_DuplicateCode_Throws() {
        when(voucherRepository.existsByCodeIgnoreCase("VTEA20")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> voucherService.createVoucher(createRequest));
        assertTrue(ex.getMessage().contains("đã tồn tại"));
        verify(voucherRepository, never()).save(any());
    }

    @Test
    void createVoucher_InvalidConstraints_Throws() {
        when(voucherRepository.existsByCodeIgnoreCase("VTEA20")).thenReturn(false);

        // Null discountType
        createRequest.setDiscountType(null);
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));

        // discountValue <= 0 or null
        createRequest.setDiscountType(DiscountType.PERCENT);
        createRequest.setDiscountValue(BigDecimal.ZERO);
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));
        createRequest.setDiscountValue(null);
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));

        // PERCENT > 100
        createRequest.setDiscountValue(new BigDecimal("101"));
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));

        // Negative minOrderAmount
        createRequest.setDiscountValue(new BigDecimal("20"));
        createRequest.setMinOrderAmount(new BigDecimal("-1000"));
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));

        // Non-positive maxDiscountAmount
        createRequest.setMinOrderAmount(BigDecimal.ZERO);
        createRequest.setMaxDiscountAmount(BigDecimal.ZERO);
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));

        // Non-positive usageLimit
        createRequest.setMaxDiscountAmount(new BigDecimal("30000"));
        createRequest.setUsageLimit(0);
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));

        // endDate before startDate
        createRequest.setUsageLimit(10);
        createRequest.setStartDate(LocalDateTime.of(2026, 12, 10, 0, 0));
        createRequest.setEndDate(LocalDateTime.of(2026, 12, 1, 0, 0));
        assertThrows(IllegalArgumentException.class, () -> voucherService.createVoucher(createRequest));
    }

    @Test
    void updateVoucher_Success_AllFields() {
        UpdateVoucherRequest update = new UpdateVoucherRequest();
        update.setCode("  newcode  ");
        update.setDescription("  Mô tả mới  ");
        update.setDiscountType(DiscountType.FIXED);
        update.setDiscountValue(new BigDecimal("25000"));
        update.setMinOrderAmount(new BigDecimal("100000"));
        update.setMaxDiscountAmount(new BigDecimal("50000"));
        update.setUsageLimit(200);
        update.setStartDate(LocalDateTime.of(2026, 11, 1, 0, 0));
        update.setEndDate(LocalDateTime.of(2027, 1, 1, 0, 0));
        update.setIsActive(false);

        when(voucherRepository.findById(1)).thenReturn(Optional.of(percentVoucher));
        when(voucherRepository.existsByCodeIgnoreCase("NEWCODE")).thenReturn(false);
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));

        VoucherResponse res = voucherService.updateVoucher(1, update);

        assertEquals("NEWCODE", res.getCode());
        assertEquals("Mô tả mới", res.getDescription());
        assertEquals(DiscountType.FIXED, res.getDiscountType());
        assertEquals(new BigDecimal("25000"), res.getDiscountValue());
        assertEquals(new BigDecimal("100000"), res.getMinOrderAmount());
        assertEquals(200, res.getUsageLimit());
        assertFalse(res.getIsActive());
    }

    @Test
    void updateVoucher_SameCode_DoesNotCheckDuplicate() {
        UpdateVoucherRequest update = new UpdateVoucherRequest();
        update.setCode("vtea10");

        when(voucherRepository.findById(1)).thenReturn(Optional.of(percentVoucher));
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));

        VoucherResponse res = voucherService.updateVoucher(1, update);

        assertEquals("VTEA10", res.getCode());
        verify(voucherRepository, never()).existsByCodeIgnoreCase(anyString());
    }

    @Test
    void updateVoucher_NullFieldsKeepOriginal() {
        UpdateVoucherRequest empty = new UpdateVoucherRequest();
        when(voucherRepository.findById(1)).thenReturn(Optional.of(percentVoucher));
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));

        VoucherResponse res = voucherService.updateVoucher(1, empty);

        assertEquals("VTEA10", res.getCode());
        assertEquals(new BigDecimal("10"), res.getDiscountValue());
    }

    @Test
    void updateVoucher_DuplicateNewCode_Throws() {
        UpdateVoucherRequest update = new UpdateVoucherRequest();
        update.setCode("GIAM15K");

        when(voucherRepository.findById(1)).thenReturn(Optional.of(percentVoucher));
        when(voucherRepository.existsByCodeIgnoreCase("GIAM15K")).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> voucherService.updateVoucher(1, update));
        verify(voucherRepository, never()).save(any());
    }

    @Test
    void updateVoucher_UsageLimitLessThanUsedCount_Throws() {
        UpdateVoucherRequest update = new UpdateVoucherRequest();
        update.setUsageLimit(5); // percentVoucher.usedCount = 10

        when(voucherRepository.findById(1)).thenReturn(Optional.of(percentVoucher));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> voucherService.updateVoucher(1, update));
        assertTrue(ex.getMessage().contains("10"));
    }

    @Test
    void updateVoucher_NullRequestOrNotFound_Throws() {
        assertThrows(IllegalArgumentException.class, () -> voucherService.updateVoucher(1, null));

        when(voucherRepository.findById(99)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class,
                () -> voucherService.updateVoucher(99, new UpdateVoucherRequest()));
    }

    @Test
    void deleteVoucher_SoftDeletesBySettingIsActiveFalse() {
        when(voucherRepository.findById(1)).thenReturn(Optional.of(percentVoucher));
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));

        voucherService.deleteVoucher(1);

        ArgumentCaptor<Voucher> captor = ArgumentCaptor.forClass(Voucher.class);
        verify(voucherRepository).save(captor.capture());
        assertFalse(captor.getValue().getIsActive());
    }

    @Test
    void deleteVoucher_NotFound_Throws() {
        when(voucherRepository.findById(99)).thenReturn(Optional.empty());

        assertThrows(NoSuchElementException.class, () -> voucherService.deleteVoucher(99));
        verify(voucherRepository, never()).save(any());
    }

    // ===================== Validate & Discount Tests =====================

    @Test
    void validateVoucher_PercentWithoutCapHit_ReturnsExactPercentDiscount() {
        when(voucherRepository.findByCodeIgnoreCase("VTEA10")).thenReturn(Optional.of(percentVoucher));

        ValidateVoucherResponse res = voucherService.validateVoucher("  VTEA10 ", new BigDecimal("100000"));

        assertTrue(res.isValid());
        assertEquals(1, res.getVoucherId());
        assertEquals("VTEA10", res.getCode());
        assertEquals(new BigDecimal("10000"), res.getDiscountAmount());
        assertEquals(new BigDecimal("90000"), res.getSubtotalAfterDiscount());
    }

    @Test
    void validateVoucher_PercentExceedingMaxDiscount_CapsAtMaxDiscountAmount() {
        when(voucherRepository.findByCodeIgnoreCase("VTEA10")).thenReturn(Optional.of(percentVoucher));

        // 10% của 500.000 = 50.000 > maxDiscountAmount (30.000) -> giảm tối đa 30.000
        ValidateVoucherResponse res = voucherService.validateVoucher("VTEA10", new BigDecimal("500000"));

        assertTrue(res.isValid());
        assertEquals(new BigDecimal("30000"), res.getDiscountAmount());
        assertEquals(new BigDecimal("470000"), res.getSubtotalAfterDiscount());
    }

    @Test
    void validateVoucher_PercentWithNoMaxDiscount_CalculatesFullPercent() {
        percentVoucher.setMaxDiscountAmount(null);
        when(voucherRepository.findByCodeIgnoreCase("VTEA10")).thenReturn(Optional.of(percentVoucher));

        ValidateVoucherResponse res = voucherService.validateVoucher("VTEA10", new BigDecimal("500000"));

        assertEquals(new BigDecimal("50000"), res.getDiscountAmount());
        assertEquals(new BigDecimal("450000"), res.getSubtotalAfterDiscount());
    }

    @Test
    void validateVoucher_FixedDiscount_SuccessAndCappedAtSubtotal() {
        fixedVoucher.setMinOrderAmount(BigDecimal.ZERO);
        when(voucherRepository.findByCodeIgnoreCase("GIAM15K")).thenReturn(Optional.of(fixedVoucher));

        // Đơn 50.000 -> giảm 15.000
        ValidateVoucherResponse res1 = voucherService.validateVoucher("GIAM15K", new BigDecimal("50000"));
        assertEquals(new BigDecimal("15000"), res1.getDiscountAmount());
        assertEquals(new BigDecimal("35000"), res1.getSubtotalAfterDiscount());

        // Đơn 10.000 < 15.000 -> giảm tối đa bằng subtotal (10.000), không âm
        ValidateVoucherResponse res2 = voucherService.validateVoucher("GIAM15K", new BigDecimal("10000"));
        assertEquals(new BigDecimal("10000"), res2.getDiscountAmount());
        assertEquals(BigDecimal.ZERO, res2.getSubtotalAfterDiscount());
    }

    @Test
    void validateVoucher_InvalidInputsOrNotFound_Throws() {
        assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher(null, new BigDecimal("100000")));
        assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("   ", new BigDecimal("100000")));
        assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("VTEA10", null));
        assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("VTEA10", new BigDecimal("-1")));

        when(voucherRepository.findByCodeIgnoreCase("NOPE")).thenReturn(Optional.empty());
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("NOPE", new BigDecimal("100000")));
        assertTrue(ex.getMessage().contains("không tồn tại"));
    }

    @Test
    void validateVoucher_Inactive_Throws() {
        percentVoucher.setIsActive(false);
        when(voucherRepository.findByCodeIgnoreCase("VTEA10")).thenReturn(Optional.of(percentVoucher));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("VTEA10", new BigDecimal("100000")));
        assertTrue(ex.getMessage().contains("ngừng hoạt động"));
    }

    @Test
    void validateVoucher_NotStartedOrExpired_Throws() {
        // Chưa đến ngày áp dụng
        percentVoucher.setStartDate(LocalDateTime.now().plusDays(1));
        when(voucherRepository.findByCodeIgnoreCase("VTEA10")).thenReturn(Optional.of(percentVoucher));
        IllegalArgumentException ex1 = assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("VTEA10", new BigDecimal("100000")));
        assertTrue(ex1.getMessage().contains("chưa đến thời gian"));

        // Đã hết hạn
        percentVoucher.setStartDate(LocalDateTime.now().minusDays(10));
        percentVoucher.setEndDate(LocalDateTime.now().minusMinutes(1));
        IllegalArgumentException ex2 = assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("VTEA10", new BigDecimal("100000")));
        assertTrue(ex2.getMessage().contains("hết hạn"));
    }

    @Test
    void validateVoucher_UsageLimitReached_Throws() {
        percentVoucher.setUsageLimit(10);
        percentVoucher.setUsedCount(10);
        when(voucherRepository.findByCodeIgnoreCase("VTEA10")).thenReturn(Optional.of(percentVoucher));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("VTEA10", new BigDecimal("100000")));
        assertTrue(ex.getMessage().contains("hết lượt"));
    }

    @Test
    void validateVoucher_BelowMinOrderAmount_Throws() {
        when(voucherRepository.findByCodeIgnoreCase("VTEA10")).thenReturn(Optional.of(percentVoucher));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> voucherService.validateVoucher("VTEA10", new BigDecimal("49999")));
        assertTrue(ex.getMessage().contains("50000"));
    }

    @Test
    void validateVoucher_NullUsedCountAndNullMinOrder_HandledSafely() {
        fixedVoucher.setUsedCount(null);
        fixedVoucher.setMinOrderAmount(null);
        fixedVoucher.setUsageLimit(5);
        when(voucherRepository.findByCodeIgnoreCase("GIAM15K")).thenReturn(Optional.of(fixedVoucher));

        ValidateVoucherResponse res = voucherService.validateVoucher("GIAM15K", new BigDecimal("20000"));
        assertTrue(res.isValid());
        assertEquals(new BigDecimal("15000"), res.getDiscountAmount());
    }

    @Test
    void calculateDiscount_EdgeCases_ReturnsZero() {
        assertEquals(BigDecimal.ZERO, voucherService.calculateDiscount(null, new BigDecimal("50000")));
        assertEquals(BigDecimal.ZERO, voucherService.calculateDiscount(fixedVoucher, null));
        assertEquals(BigDecimal.ZERO, voucherService.calculateDiscount(fixedVoucher, BigDecimal.ZERO));

        Voucher negativeValVoucher = new Voucher();
        negativeValVoucher.setDiscountType(DiscountType.FIXED);
        negativeValVoucher.setDiscountValue(new BigDecimal("-5000"));
        assertEquals(BigDecimal.ZERO, voucherService.calculateDiscount(negativeValVoucher, new BigDecimal("50000")));
    }

    @Test
    void createVoucher_WithNullOptionalFields_Succeeds() {
        CreateVoucherRequest minimal = new CreateVoucherRequest();
        minimal.setCode("MINIMAL10");
        minimal.setDiscountType(DiscountType.FIXED);
        minimal.setDiscountValue(new BigDecimal("10000"));
        minimal.setMinOrderAmount(null);
        minimal.setMaxDiscountAmount(null);
        minimal.setUsageLimit(null);
        minimal.setStartDate(null);
        minimal.setEndDate(null);

        when(voucherRepository.existsByCodeIgnoreCase("MINIMAL10")).thenReturn(false);
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));

        VoucherResponse res = voucherService.createVoucher(minimal);
        assertEquals("MINIMAL10", res.getCode());
        assertNull(res.getMaxDiscountAmount());
        assertNull(res.getUsageLimit());
        assertNull(res.getStartDate());
        assertNull(res.getEndDate());
    }

    @Test
    void updateVoucher_WithNullMinOrderAndNullUsedCountAndOnlyStartDate_Succeeds() {
        fixedVoucher.setMinOrderAmount(null);
        fixedVoucher.setUsedCount(null);
        fixedVoucher.setStartDate(LocalDateTime.of(2026, 11, 1, 0, 0));
        fixedVoucher.setEndDate(null);

        UpdateVoucherRequest update = new UpdateVoucherRequest();
        update.setDescription("Updated");

        when(voucherRepository.findById(2)).thenReturn(Optional.of(fixedVoucher));
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));

        VoucherResponse res = voucherService.updateVoucher(2, update);
        assertEquals("Updated", res.getDescription());
    }

    @Test
    void consumeVoucherUsage_SuccessAndFailure() {
        when(voucherRepository.incrementUsedCountIfAvailable(1)).thenReturn(1);
        assertDoesNotThrow(() -> voucherService.consumeVoucherUsage(1));

        when(voucherRepository.incrementUsedCountIfAvailable(2)).thenReturn(0);
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> voucherService.consumeVoucherUsage(2));
        assertTrue(ex.getMessage().contains("hết lượt"));
    }
}
