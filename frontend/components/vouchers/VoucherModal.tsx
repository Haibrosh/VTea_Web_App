"use client";

import React, { useState } from "react";
import { X, Loader2, AlertCircle } from "lucide-react";
import {
  CreateVoucherRequest,
  DiscountType,
  UpdateVoucherRequest,
  VoucherResponse,
} from "@/types/voucher";

interface VoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    payload: CreateVoucherRequest | UpdateVoucherRequest,
    voucherId?: number
  ) => Promise<void>;
  voucherToEdit?: VoucherResponse | null;
}

function toDateTimeLocalValue(isoString: string | null | undefined): string {
  if (!isoString) return "";
  // LocalDateTime từ BE có dạng YYYY-MM-DDTHH:mm:ss(.SSS) -> lấy YYYY-MM-DDTHH:mm cho input datetime-local
  return isoString.length >= 16 ? isoString.slice(0, 16) : isoString;
}

function toLocalDateTimePayload(inputValue: string): string | null {
  const trimmed = inputValue.trim();
  if (!trimmed) return null;
  return trimmed.length === 16 ? `${trimmed}:00` : trimmed;
}

export default function VoucherModal({
  isOpen,
  onClose,
  onSave,
  voucherToEdit,
}: VoucherModalProps) {
  const isEditing = !!voucherToEdit;

  const [code, setCode] = useState(() => voucherToEdit?.code ?? "");
  const [description, setDescription] = useState(
    () => voucherToEdit?.description ?? ""
  );
  const [discountType, setDiscountType] = useState<DiscountType>(
    () => voucherToEdit?.discountType ?? "PERCENT"
  );
  const [discountValue, setDiscountValue] = useState(() =>
    voucherToEdit?.discountValue != null
      ? String(voucherToEdit.discountValue)
      : ""
  );
  const [maxDiscountAmount, setMaxDiscountAmount] = useState(() =>
    voucherToEdit?.discountType === "PERCENT" &&
    voucherToEdit?.maxDiscountAmount != null
      ? String(voucherToEdit.maxDiscountAmount)
      : ""
  );
  const [minOrderAmount, setMinOrderAmount] = useState(() =>
    voucherToEdit?.minOrderAmount != null
      ? String(voucherToEdit.minOrderAmount)
      : "0"
  );
  const [usageLimit, setUsageLimit] = useState(() =>
    voucherToEdit?.usageLimit != null ? String(voucherToEdit.usageLimit) : ""
  );
  const [startDate, setStartDate] = useState(() =>
    toDateTimeLocalValue(voucherToEdit?.startDate)
  );
  const [endDate, setEndDate] = useState(() =>
    toDateTimeLocalValue(voucherToEdit?.endDate)
  );
  const [isActive, setIsActive] = useState(
    () => voucherToEdit?.isActive ?? true
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleDiscountTypeChange = (nextType: DiscountType) => {
    setDiscountType(nextType);
    if (nextType === "FIXED") {
      setMaxDiscountAmount("");
    }
    setFormError(null);
  };

  const validateForm = (): string | null => {
    const trimmedCode = code.trim();
    if (!trimmedCode) {
      return "Mã voucher không được để trống!";
    }
    if (trimmedCode.length > 50) {
      return "Mã voucher không được vượt quá 50 ký tự!";
    }

    const parsedDiscountValue = Number(discountValue);
    if (
      discountValue.trim() === "" ||
      Number.isNaN(parsedDiscountValue) ||
      parsedDiscountValue <= 0
    ) {
      return "Giá trị giảm giá phải lớn hơn 0!";
    }
    if (discountType === "PERCENT" && parsedDiscountValue > 100) {
      return "Phần trăm giảm giá không được vượt quá 100%!";
    }

    if (minOrderAmount.trim() !== "") {
      const parsedMinOrder = Number(minOrderAmount);
      if (Number.isNaN(parsedMinOrder) || parsedMinOrder < 0) {
        return "Giá trị đơn hàng tối thiểu không được âm!";
      }
    }

    if (discountType === "PERCENT" && maxDiscountAmount.trim() !== "") {
      const parsedMaxDiscount = Number(maxDiscountAmount);
      if (Number.isNaN(parsedMaxDiscount) || parsedMaxDiscount <= 0) {
        return "Mức giảm tối đa phải lớn hơn 0!";
      }
    }

    if (usageLimit.trim() !== "") {
      const parsedUsageLimit = Number(usageLimit);
      if (
        !Number.isInteger(parsedUsageLimit) ||
        parsedUsageLimit <= 0
      ) {
        return "Giới hạn lượt sử dụng phải là số nguyên lớn hơn 0!";
      }
      if (
        isEditing &&
        voucherToEdit &&
        parsedUsageLimit < voucherToEdit.usedCount
      ) {
        return `Giới hạn lượt sử dụng không được nhỏ hơn số lượt đã dùng (${voucherToEdit.usedCount})!`;
      }
    }

    if (startDate.trim() && endDate.trim()) {
      const startMs = new Date(startDate).getTime();
      const endMs = new Date(endDate).getTime();
      if (endMs <= startMs) {
        return "Ngày kết thúc phải sau ngày bắt đầu!";
      }
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError(null);
    const trimmedDesc = description.trim();
    const trimmedMinOrder = minOrderAmount.trim();
    const trimmedMaxDiscount = maxDiscountAmount.trim();
    const trimmedUsageLimit = usageLimit.trim();

    const payload: CreateVoucherRequest | UpdateVoucherRequest = {
      code: code.trim().toUpperCase(),
      description: trimmedDesc ? trimmedDesc : null,
      discountType,
      discountValue: Number(discountValue),
      minOrderAmount: trimmedMinOrder === "" ? 0 : Number(trimmedMinOrder),
      maxDiscountAmount:
        discountType === "PERCENT" && trimmedMaxDiscount !== ""
          ? Number(trimmedMaxDiscount)
          : null,
      usageLimit:
        trimmedUsageLimit !== "" ? Number(trimmedUsageLimit) : null,
      startDate: toLocalDateTimePayload(startDate),
      endDate: toLocalDateTimePayload(endDate),
      isActive,
    };

    try {
      setIsSubmitting(true);
      await onSave(payload, voucherToEdit?.voucherId);
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Không thể lưu thông tin voucher.";
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-surface rounded-[var(--radius-card)] w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-elevated">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-primary shrink-0">
          <h2 className="text-lg font-bold text-accent">
            {isEditing ? "Cập nhật Voucher" : "Thêm Voucher mới"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-accent hover:text-primary-foreground transition-colors disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-6 flex flex-col gap-4 overflow-y-auto"
        >
          {formError && (
            <div className="flex items-start gap-2.5 p-3 rounded-[var(--radius-control)] bg-red-50 border border-red-200 text-danger text-sm">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Mã voucher */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Mã voucher *
              </label>
              <input
                type="text"
                maxLength={50}
                placeholder="VD: VTEA10"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setFormError(null);
                }}
                className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background uppercase font-semibold tracking-wide"
              />
              <p className="text-xs text-muted mt-1">
                Tối đa 50 ký tự, tự động viết hoa.
              </p>
            </div>

            {/* Loại giảm giá */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Loại giảm giá *
              </label>
              <select
                value={discountType}
                onChange={(e) =>
                  handleDiscountTypeChange(e.target.value as DiscountType)
                }
                className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background"
              >
                <option value="PERCENT">Theo phần trăm (%)</option>
                <option value="FIXED">Số tiền cố định (VNĐ)</option>
              </select>
            </div>
          </div>

          {/* Mô tả */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Mô tả
            </label>
            <input
              type="text"
              maxLength={255}
              placeholder="VD: Giảm 10% tối đa 50.000đ cho đơn từ 100.000đ"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Giá trị giảm */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                {discountType === "PERCENT"
                  ? "Phần trăm giảm (%) *"
                  : "Số tiền giảm (VNĐ) *"}
              </label>
              <input
                type="number"
                min={discountType === "PERCENT" ? 1 : 100}
                max={discountType === "PERCENT" ? 100 : undefined}
                step="any"
                placeholder={discountType === "PERCENT" ? "VD: 10" : "VD: 20000"}
                value={discountValue}
                onChange={(e) => {
                  setDiscountValue(e.target.value);
                  setFormError(null);
                }}
                className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background"
              />
            </div>

            {/* Mức giảm tối đa (chỉ hiện với PERCENT) */}
            {discountType === "PERCENT" && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Giảm tối đa (VNĐ)
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  placeholder="Để trống nếu không giới hạn"
                  value={maxDiscountAmount}
                  onChange={(e) => {
                    setMaxDiscountAmount(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                />
              </div>
            )}

            {/* Đơn tối thiểu */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Đơn hàng tối thiểu (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                placeholder="0"
                value={minOrderAmount}
                onChange={(e) => {
                  setMinOrderAmount(e.target.value);
                  setFormError(null);
                }}
                className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background"
              />
            </div>

            {/* Giới hạn lượt sử dụng */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Giới hạn lượt sử dụng
                {isEditing && voucherToEdit && (
                  <span className="text-xs text-muted ml-1">
                    (Đã dùng: {voucherToEdit.usedCount})
                  </span>
                )}
              </label>
              <input
                type="number"
                min={1}
                step={1}
                placeholder="Để trống nếu không giới hạn"
                value={usageLimit}
                onChange={(e) => {
                  setUsageLimit(e.target.value);
                  setFormError(null);
                }}
                className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background"
              />
            </div>
          </div>

          {/* Thời gian áp dụng */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Ngày bắt đầu
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setFormError(null);
                }}
                className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Ngày kết thúc
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setFormError(null);
                }}
                className="w-full px-3 py-2 border border-border rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-primary bg-background"
              />
            </div>
          </div>

          {/* Trạng thái hoạt động */}
          <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-primary rounded border-border cursor-pointer"
            />
            <span className="text-sm font-medium text-foreground">
              Kích hoạt mã giảm giá ngay
            </span>
          </label>

          {/* Footer Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-border mt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-[var(--radius-control)] border border-border text-foreground font-medium hover:bg-cream-200 transition-colors disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-[var(--radius-control)] bg-primary text-accent font-bold hover:bg-primary-hover transition-colors shadow-soft disabled:opacity-60"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              {isEditing ? "Lưu thay đổi" : "Tạo voucher"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
