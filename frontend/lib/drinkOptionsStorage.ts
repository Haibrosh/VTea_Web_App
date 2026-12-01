import {
  DEFAULT_ICE_LEVEL,
  DEFAULT_SUGAR_LEVEL,
  DrinkLevel,
} from '@/types/pos';

const STORAGE_KEY = 'vtea_invoice_drink_options';

export interface StoredDrinkOption {
  sugarLevel: DrinkLevel;
  iceLevel: DrinkLevel;
}

/**
 * Lưu tạm mức Đường & Đá theo invoiceId ở localStorage
 * để hiển thị trên Bill 80mm và trang Hóa đơn khi BE chưa có API.
 */
export function saveInvoiceDrinkOptions(
  invoiceId: number,
  items: Array<{ sugarLevel?: DrinkLevel; iceLevel?: DrinkLevel }>
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: Record<string, StoredDrinkOption[]> = raw ? JSON.parse(raw) : {};
    parsed[String(invoiceId)] = items.map((item) => ({
      sugarLevel: item.sugarLevel ?? DEFAULT_SUGAR_LEVEL,
      iceLevel: item.iceLevel ?? DEFAULT_ICE_LEVEL,
    }));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

/**
 * Đọc lại mức Đường & Đá đã lưu tạm cho một invoiceId.
 */
export function getInvoiceDrinkOptions(
  invoiceId: number
): StoredDrinkOption[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: Record<string, StoredDrinkOption[]> = JSON.parse(raw);
    const options = parsed[String(invoiceId)];
    return Array.isArray(options) ? options : null;
  } catch {
    return null;
  }
}
