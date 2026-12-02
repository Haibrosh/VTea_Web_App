"use client";

import React, { useState } from 'react';
import {
  ShoppingCart,
  ChevronDown,
  CreditCard,
  Ticket,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { CartItem } from '@/types/pos';
import CartItemRow from './CartItemRow';

interface CartProps {
  onOpenToppingModalForCartItem?: (item: CartItem) => void;
  onCheckout?: () => void;
  isCheckingOut?: boolean;
}

export default function Cart({
  onOpenToppingModalForCartItem,
  onCheckout,
  isCheckingOut = false,
}: CartProps) {
  const {
    cartItems,
    paymentMethod,
    setPaymentMethod,
    updateQuantity,
    removeItem,
    clearCart,
    updateToppingInCart,
    removeToppingFromCart,
    appliedVoucher,
    voucherError,
    isValidatingVoucher,
    applyVoucher,
    removeVoucher,
    clearVoucherError,
    subtotal,
    discountAmount,
    vat,
    total,
  } = useCart();

  const [voucherInput, setVoucherInput] = useState('');

  const formatMoney = (value: number) =>
    new Intl.NumberFormat('vi-VN').format(value) + 'đ';

  const formattedSubtotal = formatMoney(subtotal);
  const formattedDiscount = formatMoney(discountAmount);
  const formattedVat = formatMoney(vat);
  const formattedTotal = formatMoney(total);

  const handleApplyVoucher = async () => {
    const trimmed = voucherInput.trim().toUpperCase();
    if (!trimmed || isValidatingVoucher || cartItems.length === 0) return;
    const success = await applyVoucher(trimmed);
    if (success) {
      setVoucherInput('');
    }
  };

  const handleRemoveVoucher = () => {
    removeVoucher();
    setVoucherInput('');
  };

  return (
    <div className="flex flex-col h-full bg-surface rounded-3xl border border-border/80 shadow-soft overflow-hidden">
      {/* Header Giỏ hàng */}
      <div className="flex items-center justify-between px-6 py-4.5 border-b border-border/60">
        <h2 className="text-base font-bold text-foreground">Đơn hàng</h2>
        <button
          type="button"
          onClick={clearCart}
          disabled={cartItems.length === 0}
          className="text-xs font-semibold text-danger hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer transition-colors"
        >
          Xóa tất cả
        </button>
      </div>

      {/* Danh sách các món trong giỏ */}
      <div className="flex-1 overflow-y-auto px-6 divide-y divide-border/60">
        {cartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[220px] text-muted py-12">
            <ShoppingCart size={36} className="stroke-[1.3] text-muted/50 mb-3" />
            <span className="text-xs font-medium text-muted">
              Chưa có món nào
            </span>
          </div>
        ) : (
          cartItems.map((item) => (
            <CartItemRow
              key={item.id}
              item={item}
              onUpdateQuantity={updateQuantity}
              onRemoveItem={removeItem}
              onOpenToppingModal={(cartItem) => {
                if (onOpenToppingModalForCartItem) {
                  onOpenToppingModalForCartItem(cartItem);
                }
              }}
              onUpdateTopping={updateToppingInCart}
              onRemoveTopping={removeToppingFromCart}
            />
          ))
        )}
      </div>

      {/* Footer Tổng kết thanh toán */}
      <div className="px-6 py-4.5 border-t border-border/60 bg-cream-50/40">
        {/* Mã giảm giá (Voucher) */}
        <div className="mb-3.5 pb-3.5 border-b border-border/60">
          {appliedVoucher ? (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-tea-50 border border-success/30">
              <div className="flex items-center gap-2 min-w-0">
                <Ticket size={15} className="text-success shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-success tracking-wide">
                      {appliedVoucher.code}
                    </span>
                    {isValidatingVoucher && (
                      <Loader2 size={12} className="animate-spin text-success" />
                    )}
                  </div>
                  {appliedVoucher.description && (
                    <p className="text-[11px] text-muted truncate">
                      {appliedVoucher.description}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveVoucher}
                disabled={isValidatingVoucher}
                title="Gỡ mã giảm giá"
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-danger hover:bg-red-50 transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <X size={13} />
                <span>Gỡ mã</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Ticket
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                />
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => {
                    setVoucherInput(e.target.value.toUpperCase());
                    if (voucherError) clearVoucherError();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyVoucher();
                    }
                  }}
                  disabled={cartItems.length === 0 || isValidatingVoucher}
                  placeholder="Nhập mã voucher..."
                  maxLength={50}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-border bg-surface text-xs font-semibold uppercase placeholder:normal-case placeholder:font-normal text-foreground outline-none focus:border-primary disabled:opacity-50"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyVoucher}
                disabled={
                  !voucherInput.trim() ||
                  cartItems.length === 0 ||
                  isValidatingVoucher
                }
                className="px-3.5 py-2 rounded-xl bg-primary text-accent text-xs font-bold hover:bg-primary-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                {isValidatingVoucher && (
                  <Loader2 size={13} className="animate-spin" />
                )}
                <span>Áp dụng</span>
              </button>
            </div>
          )}

          {voucherError && (
            <div className="flex items-start gap-1.5 mt-2 text-[11px] text-danger font-medium">
              <AlertCircle size={13} className="shrink-0 mt-0.5" />
              <span>{voucherError}</span>
            </div>
          )}
        </div>

        {/* Tạm tính, Giảm giá & VAT */}
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-muted">
            <span>Tạm tính:</span>
            <span className="font-medium text-foreground">{formattedSubtotal}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex items-center justify-between text-success">
              <span>Giảm giá ({appliedVoucher?.code}):</span>
              <span className="font-semibold">-{formattedDiscount}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-muted">
            <span>VAT (10%):</span>
            <span className="font-medium text-foreground">{formattedVat}</span>
          </div>
        </div>

        {/* Tổng cộng */}
        <div className="flex items-center justify-between pt-3 mt-3 border-t border-border/60">
          <span className="text-sm font-bold text-foreground">Tổng cộng:</span>
          <span className="text-lg font-bold text-[#C98A2B]">
            {formattedTotal}
          </span>
        </div>

        {/* Phương thức thanh toán */}
        <div className="mt-4">
          <label className="block text-xs text-muted mb-1.5">
            Phương thức thanh toán:
          </label>
          <div className="relative">
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full appearance-none rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer pr-10"
            >
              <option value="Tiền mặt">Tiền mặt</option>
              <option value="Chuyển khoản (QR Code)">Chuyển khoản (QR Code)</option>
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
          </div>
        </div>

        {/* Nút bấm Thanh toán */}
        <div className="mt-4">
          <button
            type="button"
            onClick={onCheckout}
            disabled={cartItems.length === 0 || isCheckingOut || isValidatingVoucher}
            className="w-full rounded-xl bg-primary py-3 px-4 text-sm font-bold text-accent shadow-soft hover:bg-primary-hover active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all flex items-center justify-center gap-2"
          >
            <CreditCard size={17} />
            <span>Thanh toán</span>
          </button>
        </div>
      </div>
    </div>
  );
}
