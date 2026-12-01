package com.kiemchung.vtea.domain.repository;

import com.kiemchung.vtea.domain.entity.Voucher;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository thao tác với bảng 'voucher'.
 */
@Repository
public interface VoucherRepository extends JpaRepository<Voucher, Integer> {

    Optional<Voucher> findByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCase(String code);

    List<Voucher> findAllByOrderByCreatedAtDesc();

    /**
     * Tăng used_count lên 1 một cách nguyên tử (atomic) nếu voucher vẫn đang hoạt động
     * và chưa vượt quá usage_limit. Trả về số bản ghi được cập nhật (1 nếu thành công, 0 nếu hết lượt/bị khóa).
     */
    @Modifying
    @Query("UPDATE Voucher v SET v.usedCount = v.usedCount + 1 " +
           "WHERE v.voucherId = :voucherId " +
           "AND v.isActive = true " +
           "AND (v.usageLimit IS NULL OR v.usedCount < v.usageLimit)")
    int incrementUsedCountIfAvailable(@Param("voucherId") Integer voucherId);
}
