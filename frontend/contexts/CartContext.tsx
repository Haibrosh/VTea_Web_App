"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import { toast } from 'sonner';
import {
  Product,
  CartItem,
  Topping,
  SelectedTopping,
  DrinkLevel,
  DEFAULT_SUGAR_LEVEL,
  DEFAULT_ICE_LEVEL,
} from '@/types/pos';
import { ValidateVoucherResponse } from '@/types/voucher';
import { voucherService } from '@/services/voucherService';
import { useAuth } from '@/contexts/AuthContext';

interface CartContextType {
  cartItems: CartItem[];
  paymentMethod: string;
  setPaymentMethod: (method: string) => void;
  // Các action giỏ hàng
  addToCart: (
    product: Product,
    toppings?: SelectedTopping[],
    sugarLevel?: DrinkLevel,
    iceLevel?: DrinkLevel
  ) => void;
  addToCartItemToppings: (
    cartItemId: string,
    newToppings: SelectedTopping[],
    sugarLevel?: DrinkLevel,
    iceLevel?: DrinkLevel
  ) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  // Quản lý topping trực tiếp trên dòng món
  updateToppingInCart: (cartItemId: string, topping: Topping, delta: number) => void;
  removeToppingFromCart: (cartItemId: string, toppingId: string) => void;
  // Voucher
  appliedVoucher: ValidateVoucherResponse | null;
  voucherError: string | null;
  isValidatingVoucher: boolean;
  applyVoucher: (code: string) => Promise<boolean>;
  removeVoucher: () => void;
  clearVoucherError: () => void;
  // Thanh toán
  subtotal: number;
  discountAmount: number;
  vat: number;
  total: number;
  checkout: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<string>('Tiền mặt');
  const [appliedVoucher, setAppliedVoucher] = useState<ValidateVoucherResponse | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);
  const lastValidatedSubtotalRef = useRef<number | null>(null);
  const { user, isLoading: isAuthLoading } = useAuth();
  const prevUsernameRef = useRef<string | null | undefined>(undefined);

  // Load giỏ hàng từ localStorage nếu có
  useEffect(() => {
    try {
      const saved = localStorage.getItem('vtea_pos_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCartItems(
            parsed.map((item: CartItem) => ({
              ...item,
              sugarLevel: item.sugarLevel ?? DEFAULT_SUGAR_LEVEL,
              iceLevel: item.iceLevel ?? DEFAULT_ICE_LEVEL,
            }))
          );
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Lưu giỏ hàng vào localStorage khi thay đổi
  useEffect(() => {
    try {
      localStorage.setItem('vtea_pos_cart', JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  // Thêm món vào giỏ (tách dòng nếu cùng món nhưng khác đường/đá hoặc topping)
  const addToCart = (
    product: Product,
    toppings: SelectedTopping[] = [],
    sugarLevel: DrinkLevel = DEFAULT_SUGAR_LEVEL,
    iceLevel: DrinkLevel = DEFAULT_ICE_LEVEL
  ) => {
    setCartItems((prevItems) => {
      // Tạo chữ ký topping để kiểm tra trùng
      const toppingKey = toppings
        .map((t) => `${t.id}:${t.quantity}`)
        .sort()
        .join('|');

      const existingIndex = prevItems.findIndex((item) => {
        if (item.product.id !== product.id) return false;
        if ((item.sugarLevel ?? DEFAULT_SUGAR_LEVEL) !== sugarLevel) return false;
        if ((item.iceLevel ?? DEFAULT_ICE_LEVEL) !== iceLevel) return false;
        const itemToppingKey = item.toppings
          .map((t) => `${t.id}:${t.quantity}`)
          .sort()
          .join('|');
        return itemToppingKey === toppingKey;
      });

      if (existingIndex > -1) {
        const updated = [...prevItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return updated;
      }

      const newItem: CartItem = {
        id: `${product.id}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        product,
        quantity: 1,
        toppings,
        sugarLevel,
        iceLevel,
      };
      return [...prevItems, newItem];
    });
  };

  // Bổ sung thêm topping và/hoặc cập nhật đường/đá cho 1 item đã có sẵn trong giỏ từ modal
  const addToCartItemToppings = (
    cartItemId: string,
    newToppings: SelectedTopping[],
    sugarLevel?: DrinkLevel,
    iceLevel?: DrinkLevel
  ) => {
    if (
      newToppings.length === 0 &&
      sugarLevel === undefined &&
      iceLevel === undefined
    ) {
      return;
    }

    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== cartItemId) return item;

        const mergedToppings = [...item.toppings];

        newToppings.forEach((addedTop) => {
          const idx = mergedToppings.findIndex((t) => t.id === addedTop.id);
          if (idx > -1) {
            mergedToppings[idx] = {
              ...mergedToppings[idx],
              quantity: mergedToppings[idx].quantity + addedTop.quantity,
            };
          } else {
            mergedToppings.push(addedTop);
          }
        });

        return {
          ...item,
          toppings: mergedToppings,
          sugarLevel: sugarLevel ?? item.sugarLevel ?? DEFAULT_SUGAR_LEVEL,
          iceLevel: iceLevel ?? item.iceLevel ?? DEFAULT_ICE_LEVEL,
        };
      })
    );
  };

  // Cập nhật số lượng của một dòng trong giỏ
  const updateQuantity = (cartItemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === cartItemId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  // Xóa 1 dòng món khỏi giỏ
  const removeItem = (cartItemId: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== cartItemId));
  };

  // Xóa tất cả giỏ hàng
  const clearCart = useCallback(() => {
    setCartItems([]);
    setAppliedVoucher(null);
    setVoucherError(null);
    lastValidatedSubtotalRef.current = null;
    try {
      localStorage.removeItem('vtea_pos_cart');
    } catch {
      // ignore
    }
  }, []);

  // Làm trống giỏ hàng khi đăng xuất hoặc đổi sang tài khoản khác
  useEffect(() => {
    if (isAuthLoading) return;

    const currentUsername = user?.username ?? null;
    if (currentUsername === null) {
      clearCart();
    } else if (
      prevUsernameRef.current !== undefined &&
      prevUsernameRef.current !== null &&
      prevUsernameRef.current !== currentUsername
    ) {
      clearCart();
    }
    prevUsernameRef.current = currentUsername;
  }, [user?.username, isAuthLoading, clearCart]);

  // Tăng/giảm số lượng 1 topping trên dòng giỏ hàng
  const updateToppingInCart = (
    cartItemId: string,
    topping: Topping,
    delta: number
  ) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== cartItemId) return item;

        const existingTopIndex = item.toppings.findIndex((t) => t.id === topping.id);
        let updatedToppings = [...item.toppings];

        if (existingTopIndex > -1) {
          const currentTop = updatedToppings[existingTopIndex];
          const newQty = currentTop.quantity + delta;
          if (newQty > 0) {
            updatedToppings[existingTopIndex] = { ...currentTop, quantity: newQty };
          } else {
            updatedToppings = updatedToppings.filter((t) => t.id !== topping.id);
          }
        } else if (delta > 0) {
          updatedToppings.push({
            id: topping.id,
            name: topping.name,
            price: topping.price,
            quantity: delta,
          });
        }

        return { ...item, toppings: updatedToppings };
      })
    );
  };

  // Xóa bỏ 1 topping khỏi dòng giỏ hàng
  const removeToppingFromCart = (cartItemId: string, toppingId: string) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== cartItemId) return item;
        return {
          ...item,
          toppings: item.toppings.filter((t) => t.id !== toppingId),
        };
      })
    );
  };

  // Tính tiền (khớp công thức Cách B tại InvoiceServiceImpl.java)
  const subtotal = cartItems.reduce((sum, item) => {
    const toppingsTotal = item.toppings.reduce(
      (topSum, t) => topSum + t.price * t.quantity,
      0
    );
    return sum + (item.product.price + toppingsTotal) * item.quantity;
  }, 0);

  const discountAmount = appliedVoucher
    ? Math.min(Math.max(0, Number(appliedVoucher.discountAmount) || 0), subtotal)
    : 0;
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const vat = Math.round(taxableAmount * 0.1);
  const total = taxableAmount + vat;

  const clearVoucherError = useCallback(() => {
    setVoucherError(null);
  }, []);

  const removeVoucher = useCallback(() => {
    setAppliedVoucher(null);
    setVoucherError(null);
    lastValidatedSubtotalRef.current = null;
  }, []);

  const applyVoucher = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const normalizedCode = rawCode.trim().toUpperCase();
      if (!normalizedCode) {
        setVoucherError('Vui lòng nhập mã giảm giá!');
        return false;
      }
      if (cartItems.length === 0) {
        setVoucherError('Vui lòng thêm món vào đơn hàng trước khi áp dụng mã!');
        return false;
      }

      setIsValidatingVoucher(true);
      setVoucherError(null);
      try {
        const result = await voucherService.validateVoucher(normalizedCode, subtotal);
        setAppliedVoucher(result);
        lastValidatedSubtotalRef.current = subtotal;
        toast.success(result.message || `Áp dụng mã ${result.code} thành công!`);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Mã giảm giá không hợp lệ!';
        setAppliedVoucher(null);
        lastValidatedSubtotalRef.current = null;
        setVoucherError(message);
        return false;
      } finally {
        setIsValidatingVoucher(false);
      }
    },
    [cartItems.length, subtotal]
  );

  // Tự động kiểm tra lại voucher khi giỏ hàng hoặc tạm tính thay đổi
  useEffect(() => {
    if (cartItems.length === 0) {
      if (appliedVoucher !== null || voucherError !== null) {
        setAppliedVoucher(null);
        setVoucherError(null);
      }
      lastValidatedSubtotalRef.current = null;
      return;
    }

    if (!appliedVoucher) return;
    if (lastValidatedSubtotalRef.current === subtotal) return;

    let isCancelled = false;
    const codeToRevalidate = appliedVoucher.code;

    const timerId = window.setTimeout(async () => {
      setIsValidatingVoucher(true);
      try {
        const updated = await voucherService.validateVoucher(codeToRevalidate, subtotal);
        if (isCancelled) return;
        setAppliedVoucher(updated);
        setVoucherError(null);
        lastValidatedSubtotalRef.current = subtotal;
      } catch (err: unknown) {
        if (isCancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : `Mã ${codeToRevalidate} không còn đủ điều kiện áp dụng.`;
        setAppliedVoucher(null);
        lastValidatedSubtotalRef.current = null;
        setVoucherError(message);
        toast.error(message);
      } finally {
        if (!isCancelled) {
          setIsValidatingVoucher(false);
        }
      }
    }, 300);

    return () => {
      isCancelled = true;
      window.clearTimeout(timerId);
    };
  }, [cartItems.length, subtotal, appliedVoucher, voucherError]);

  // Thanh toán
  const checkout = () => {
    if (cartItems.length === 0) {
      toast.error('Đơn hàng hiện chưa có món nào!');
      return;
    }

    toast.success(
      `Thanh toán thành công qua ${paymentMethod}! Tổng tiền: ${new Intl.NumberFormat('vi-VN').format(total)}đ`
    );
    clearCart();
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        paymentMethod,
        setPaymentMethod,
        addToCart,
        addToCartItemToppings,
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
        checkout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
