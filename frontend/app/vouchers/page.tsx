"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Search,
  Ticket,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Power,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { voucherService } from "@/services/voucherService";
import {
  CreateVoucherRequest,
  UpdateVoucherRequest,
  VoucherResponse,
} from "@/types/voucher";
import VoucherModal from "@/components/vouchers/VoucherModal";
import { matchesSearchTerm } from "@/lib/utils";

type VoucherStatusKey = "ACTIVE" | "INACTIVE" | "EXPIRED" | "OUT_OF_STOCK" | "UPCOMING";

interface VoucherStatusInfo {
  key: VoucherStatusKey;
  label: string;
  badgeClass: string;
}

const FILTER_TABS: Array<{ key: "ALL" | VoucherStatusKey; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "ACTIVE", label: "Đang hoạt động" },
  { key: "INACTIVE", label: "Đã tắt" },
  { key: "EXPIRED", label: "Hết hạn" },
  { key: "OUT_OF_STOCK", label: "Hết lượt" },
];

function formatCurrency(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}đ`;
}

function formatDateTime(isoString: string | null): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getVoucherStatus(voucher: VoucherResponse): VoucherStatusInfo {
  if (!voucher.isActive) {
    return {
      key: "INACTIVE",
      label: "Đã tắt",
      badgeClass: "bg-cream-200 text-muted",
    };
  }

  const now = Date.now();
  if (voucher.endDate && new Date(voucher.endDate).getTime() < now) {
    return {
      key: "EXPIRED",
      label: "Hết hạn",
      badgeClass: "bg-red-50 text-danger",
    };
  }

  if (
    voucher.usageLimit !== null &&
    voucher.usedCount >= voucher.usageLimit
  ) {
    return {
      key: "OUT_OF_STOCK",
      label: "Hết lượt",
      badgeClass: "bg-amber-50 text-amber-700",
    };
  }

  if (voucher.startDate && new Date(voucher.startDate).getTime() > now) {
    return {
      key: "UPCOMING",
      label: "Chưa áp dụng",
      badgeClass: "bg-blue-50 text-blue-700",
    };
  }

  return {
    key: "ACTIVE",
    label: "Đang hoạt động",
    badgeClass: "bg-tea-50 text-success",
  };
}

function formatDiscountValue(voucher: VoucherResponse): string {
  if (voucher.discountType === "PERCENT") {
    const base = `${voucher.discountValue}%`;
    if (voucher.maxDiscountAmount != null) {
      return `${base} (tối đa ${formatCurrency(voucher.maxDiscountAmount)})`;
    }
    return base;
  }
  return formatCurrency(voucher.discountValue);
}

export default function VouchersPage() {
  const [vouchers, setVouchers] = useState<VoucherResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | VoucherStatusKey>("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [voucherToEdit, setVoucherToEdit] = useState<VoucherResponse | null>(null);

  const [voucherToDelete, setVoucherToDelete] = useState<VoucherResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const loadVouchers = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError(null);
    try {
      const data = await voucherService.getAllVouchers();
      setVouchers(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách voucher từ máy chủ.";
      setError(message);
      toast.error(message);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    voucherService
      .getAllVouchers()
      .then((data) => {
        if (!isMounted) return;
        setVouchers(data);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        const message =
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách voucher từ máy chủ.";
        setError(message);
        toast.error(message);
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSaveVoucher = async (
    payload: CreateVoucherRequest | UpdateVoucherRequest,
    voucherId?: number
  ) => {
    try {
      if (voucherId != null) {
        await voucherService.updateVoucher(voucherId, payload as UpdateVoucherRequest);
        toast.success("Cập nhật voucher thành công!");
      } else {
        await voucherService.createVoucher(payload as CreateVoucherRequest);
        toast.success("Tạo voucher mới thành công!");
      }
      await loadVouchers(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Thao tác không thành công.";
      toast.error(message);
      throw err;
    }
  };

  const handleToggleActive = async (voucher: VoucherResponse) => {
    if (togglingId === voucher.voucherId) return;
    setTogglingId(voucher.voucherId);
    try {
      const nextActive = !voucher.isActive;
      const updated = await voucherService.toggleVoucherActive(
        voucher.voucherId,
        nextActive
      );
      setVouchers((prev) =>
        prev.map((item) =>
          item.voucherId === voucher.voucherId ? updated : item
        )
      );
      toast.success(
        nextActive
          ? `Đã kích hoạt mã ${voucher.code}`
          : `Đã tắt mã ${voucher.code}`
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể thay đổi trạng thái voucher.";
      toast.error(message);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!voucherToDelete) return;
    setIsDeleting(true);
    try {
      const msg = await voucherService.deleteVoucher(voucherToDelete.voucherId);
      toast.success(msg || `Đã vô hiệu hóa voucher ${voucherToDelete.code}`);
      setVoucherToDelete(null);
      await loadVouchers(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Không thể vô hiệu hóa voucher.";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredVouchers = vouchers.filter((voucher) => {
    const status = getVoucherStatus(voucher);
    if (statusFilter !== "ALL" && status.key !== statusFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      return (
        matchesSearchTerm(voucher.code, searchQuery) ||
        matchesSearchTerm(voucher.description ?? "", searchQuery)
      );
    }
    return true;
  });

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Quản lý Voucher
          </h1>
          <p className="text-sm text-muted">
            Tạo và quản lý mã giảm giá áp dụng tại quầy bán hàng POS
          </p>
        </div>
        <button
          onClick={() => {
            setVoucherToEdit(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 bg-primary text-accent px-4 py-2.5 rounded-[var(--radius-control)] font-bold hover:bg-primary-hover transition-colors shadow-soft"
        >
          <Plus size={18} />
          Thêm voucher
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-4 py-2 rounded-[var(--radius-control)] text-sm font-medium transition-all ${
                  active
                    ? "bg-primary text-accent font-bold shadow-soft"
                    : "bg-surface text-muted border border-border hover:bg-cream-200 hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo mã hoặc mô tả..."
            className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-[var(--radius-control)] text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {/* Table / States */}
      <div className="bg-surface rounded-[var(--radius-card)] border border-border shadow-soft overflow-x-auto min-h-[240px]">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface text-muted font-medium border-b border-border">
            <tr>
              <th className="px-5 py-4 font-semibold">Mã Voucher</th>
              <th className="px-5 py-4 font-semibold">Giảm giá</th>
              <th className="px-5 py-4 font-semibold">Đơn tối thiểu</th>
              <th className="px-5 py-4 font-semibold text-center">Lượt dùng</th>
              <th className="px-5 py-4 font-semibold">Thời gian áp dụng</th>
              <th className="px-5 py-4 font-semibold text-center">Trạng thái</th>
              <th className="px-5 py-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-6 py-16 text-center text-muted">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <Loader2 size={28} className="animate-spin text-primary" />
                    <span className="text-sm font-medium">
                      Đang tải danh sách voucher...
                    </span>
                  </div>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={7} className="px-6 py-14 text-center">
                  <div className="flex flex-col items-center justify-center gap-3 text-danger">
                    <AlertCircle size={32} />
                    <p className="text-sm font-medium">{error}</p>
                    <button
                      onClick={() => loadVouchers()}
                      className="flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] border border-border text-foreground bg-background hover:bg-cream-200 transition-colors text-sm font-medium"
                    >
                      <RefreshCw size={15} />
                      Thử lại
                    </button>
                  </div>
                </td>
              </tr>
            ) : filteredVouchers.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-16 text-center text-muted">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Ticket size={36} className="opacity-40" />
                    <p className="font-medium">
                      {vouchers.length === 0
                        ? "Chưa có voucher nào trong hệ thống."
                        : "Không tìm thấy voucher phù hợp."}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredVouchers.map((voucher) => {
                const status = getVoucherStatus(voucher);
                const isToggling = togglingId === voucher.voucherId;
                const timeRangeText =
                  voucher.startDate || voucher.endDate
                    ? `${voucher.startDate ? formatDateTime(voucher.startDate) : "Ngay lập tức"} → ${
                        voucher.endDate ? formatDateTime(voucher.endDate) : "Không giới hạn"
                      }`
                    : "Không giới hạn";

                return (
                  <tr
                    key={voucher.voucherId}
                    className="hover:bg-cream-100/50 transition-colors"
                  >
                    <td className="px-5 py-4 align-top">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-bold text-foreground tracking-wide">
                          {voucher.code}
                        </span>
                        <span className="text-xs text-muted line-clamp-2 max-w-[240px]">
                          {voucher.description || "Không có mô tả"}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 align-top font-semibold text-primary">
                      {formatDiscountValue(voucher)}
                    </td>

                    <td className="px-5 py-4 align-top text-foreground font-medium">
                      {formatCurrency(voucher.minOrderAmount)}
                    </td>

                    <td className="px-5 py-4 align-top text-center font-medium text-foreground">
                      {voucher.usageLimit == null ? (
                        <span>
                          {voucher.usedCount} /{" "}
                          <span className="text-muted">Không giới hạn</span>
                        </span>
                      ) : (
                        <span>
                          {voucher.usedCount} / {voucher.usageLimit}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 align-top text-xs text-muted max-w-[220px]">
                      {timeRangeText}
                    </td>

                    <td className="px-5 py-4 align-top text-center">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold inline-block whitespace-nowrap ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                    </td>

                    <td className="px-5 py-4 align-top">
                      <div className="flex items-center justify-end gap-2">
                        {/* Bật/tắt nhanh */}
                        <button
                          type="button"
                          onClick={() => handleToggleActive(voucher)}
                          disabled={isToggling}
                          title={
                            voucher.isActive
                              ? "Tắt mã giảm giá"
                              : "Kích hoạt mã giảm giá"
                          }
                          className={`p-2 rounded-[var(--radius-control)] border transition-colors disabled:opacity-50 ${
                            voucher.isActive
                              ? "border-border text-success hover:bg-tea-50"
                              : "border-border text-muted hover:bg-cream-200 hover:text-foreground"
                          }`}
                        >
                          {isToggling ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Power size={16} />
                          )}
                        </button>

                        {/* Sửa */}
                        <button
                          type="button"
                          onClick={() => {
                            setVoucherToEdit(voucher);
                            setIsModalOpen(true);
                          }}
                          title="Chỉnh sửa voucher"
                          className="p-2 rounded-[var(--radius-control)] border border-border text-foreground hover:bg-cream-200 transition-colors"
                        >
                          <Pencil size={16} />
                        </button>

                        {/* Vô hiệu hóa (xóa mềm) */}
                        <button
                          type="button"
                          onClick={() => setVoucherToDelete(voucher)}
                          disabled={!voucher.isActive}
                          title={
                            voucher.isActive
                              ? "Vô hiệu hóa voucher"
                              : "Voucher đã ngừng hoạt động"
                          }
                          className="p-2 rounded-[var(--radius-control)] border border-border text-danger hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Tạo / Sửa Voucher */}
      {isModalOpen && (
        <VoucherModal
          key={voucherToEdit?.voucherId ?? "create"}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setVoucherToEdit(null);
          }}
          onSave={handleSaveVoucher}
          voucherToEdit={voucherToEdit}
        />
      )}

      {/* Modal Xác nhận Vô hiệu hóa */}
      {voucherToDelete && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-[var(--radius-card)] w-full max-w-md overflow-hidden shadow-elevated">
            <div className="px-6 py-4 border-b border-border bg-primary">
              <h3 className="text-lg font-bold text-accent">
                Xác nhận vô hiệu hóa voucher
              </h3>
            </div>
            <div className="p-6">
              <p className="text-sm text-foreground leading-relaxed">
                Bạn có chắc chắn muốn vô hiệu hóa mã giảm giá{" "}
                <span className="font-bold text-primary">
                  {voucherToDelete.code}
                </span>
                ? Mã sẽ chuyển sang trạng thái ngừng hoạt động và không thể áp
                dụng tại quầy POS.
              </p>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setVoucherToDelete(null)}
                  disabled={isDeleting}
                  className="px-4 py-2 rounded-[var(--radius-control)] border border-border text-foreground font-medium hover:bg-cream-200 transition-colors disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-danger text-white font-bold hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {isDeleting && <Loader2 size={16} className="animate-spin" />}
                  Vô hiệu hóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
