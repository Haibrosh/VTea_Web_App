package com.kiemchung.vtea.domain.dto.response;

import com.kiemchung.vtea.domain.entity.DiscountType;

import java.math.BigDecimal;

/**
 * DTO trả về kết quả kiểm tra và tính toán mức giảm giá của Voucher cho đơn hàng.
 */
public class ValidateVoucherResponse {

    private boolean valid;
    private Integer voucherId;
    private String code;
    private String description;
    private DiscountType discountType;
    private BigDecimal discountValue;
    private BigDecimal discountAmount;
    private BigDecimal subtotalAfterDiscount;
    private String message;

    public boolean isValid() { return valid; }
    public void setValid(boolean valid) { this.valid = valid; }

    public Integer getVoucherId() { return voucherId; }
    public void setVoucherId(Integer voucherId) { this.voucherId = voucherId; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public DiscountType getDiscountType() { return discountType; }
    public void setDiscountType(DiscountType discountType) { this.discountType = discountType; }

    public BigDecimal getDiscountValue() { return discountValue; }
    public void setDiscountValue(BigDecimal discountValue) { this.discountValue = discountValue; }

    public BigDecimal getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(BigDecimal discountAmount) { this.discountAmount = discountAmount; }

    public BigDecimal getSubtotalAfterDiscount() { return subtotalAfterDiscount; }
    public void setSubtotalAfterDiscount(BigDecimal subtotalAfterDiscount) { this.subtotalAfterDiscount = subtotalAfterDiscount; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
