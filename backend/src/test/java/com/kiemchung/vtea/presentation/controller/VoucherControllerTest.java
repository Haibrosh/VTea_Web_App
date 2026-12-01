package com.kiemchung.vtea.presentation.controller;

import com.kiemchung.vtea.application.service.VoucherService;
import com.kiemchung.vtea.domain.dto.request.CreateVoucherRequest;
import com.kiemchung.vtea.domain.dto.request.UpdateVoucherRequest;
import com.kiemchung.vtea.domain.dto.response.ValidateVoucherResponse;
import com.kiemchung.vtea.domain.dto.response.VoucherResponse;
import com.kiemchung.vtea.domain.entity.DiscountType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * Unit test cho VoucherController.
 */
@ExtendWith(MockitoExtension.class)
class VoucherControllerTest {

    @Mock
    private VoucherService voucherService;

    @InjectMocks
    private VoucherController voucherController;

    private VoucherResponse sampleResponse;

    @BeforeEach
    void setUp() {
        sampleResponse = new VoucherResponse();
        sampleResponse.setVoucherId(1);
        sampleResponse.setCode("VTEA10");
        sampleResponse.setDiscountType(DiscountType.PERCENT);
        sampleResponse.setDiscountValue(new BigDecimal("10"));
        sampleResponse.setIsActive(true);
    }

    @Test
    void validateVoucher_Success_Returns200() {
        ValidateVoucherResponse validateRes = new ValidateVoucherResponse();
        validateRes.setValid(true);
        validateRes.setCode("VTEA10");
        validateRes.setDiscountAmount(new BigDecimal("10000"));
        when(voucherService.validateVoucher("VTEA10", new BigDecimal("100000"))).thenReturn(validateRes);

        ResponseEntity<?> res = voucherController.validateVoucher("VTEA10", new BigDecimal("100000"));

        assertEquals(200, res.getStatusCode().value());
        assertEquals(validateRes, res.getBody());
    }

    @Test
    void validateVoucher_Invalid_Returns400() {
        when(voucherService.validateVoucher("BAD", new BigDecimal("100000")))
                .thenThrow(new IllegalArgumentException("Mã giảm giá không tồn tại!"));

        ResponseEntity<?> res = voucherController.validateVoucher("BAD", new BigDecimal("100000"));

        assertEquals(400, res.getStatusCode().value());
        assertEquals("Mã giảm giá không tồn tại!", res.getBody());
    }

    @Test
    void getAllVouchers_Returns200() {
        when(voucherService.getAllVouchers()).thenReturn(List.of(sampleResponse));

        ResponseEntity<List<VoucherResponse>> res = voucherController.getAllVouchers();

        assertEquals(200, res.getStatusCode().value());
        assertEquals(1, res.getBody().size());
    }

    @Test
    void getVoucherById_SuccessAndNotFound() {
        when(voucherService.getVoucherById(1)).thenReturn(sampleResponse);
        ResponseEntity<?> ok = voucherController.getVoucherById(1);
        assertEquals(200, ok.getStatusCode().value());
        assertEquals(sampleResponse, ok.getBody());

        when(voucherService.getVoucherById(99)).thenThrow(new NoSuchElementException("Không tìm thấy"));
        ResponseEntity<?> notFound = voucherController.getVoucherById(99);
        assertEquals(404, notFound.getStatusCode().value());
    }

    @Test
    void createVoucher_SuccessAndBadRequest() {
        CreateVoucherRequest req = new CreateVoucherRequest();
        when(voucherService.createVoucher(any(CreateVoucherRequest.class))).thenReturn(sampleResponse);
        ResponseEntity<?> created = voucherController.createVoucher(req);
        assertEquals(201, created.getStatusCode().value());
        assertEquals(sampleResponse, created.getBody());

        when(voucherService.createVoucher(any(CreateVoucherRequest.class)))
                .thenThrow(new IllegalArgumentException("Trùng mã"));
        ResponseEntity<?> bad = voucherController.createVoucher(req);
        assertEquals(400, bad.getStatusCode().value());
    }

    @Test
    void updateVoucher_SuccessBadRequestAndNotFound() {
        UpdateVoucherRequest req = new UpdateVoucherRequest();
        when(voucherService.updateVoucher(eq(1), any(UpdateVoucherRequest.class))).thenReturn(sampleResponse);
        assertEquals(200, voucherController.updateVoucher(1, req).getStatusCode().value());

        when(voucherService.updateVoucher(eq(1), any(UpdateVoucherRequest.class)))
                .thenThrow(new IllegalArgumentException("Không hợp lệ"));
        assertEquals(400, voucherController.updateVoucher(1, req).getStatusCode().value());

        when(voucherService.updateVoucher(eq(99), any(UpdateVoucherRequest.class)))
                .thenThrow(new NoSuchElementException("Không tìm thấy"));
        assertEquals(404, voucherController.updateVoucher(99, req).getStatusCode().value());
    }

    @Test
    void deleteVoucher_SuccessAndNotFound() {
        doNothing().when(voucherService).deleteVoucher(1);
        assertEquals(200, voucherController.deleteVoucher(1).getStatusCode().value());

        doThrow(new NoSuchElementException("Không tìm thấy")).when(voucherService).deleteVoucher(99);
        assertEquals(404, voucherController.deleteVoucher(99).getStatusCode().value());
    }
}
