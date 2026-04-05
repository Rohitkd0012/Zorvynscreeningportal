package com.finance.repository;

import com.finance.entity.FinancialRecord;
import com.finance.entity.FinancialRecord.Type;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FinancialRecordRepository
        extends JpaRepository<FinancialRecord, Long>, JpaSpecificationExecutor<FinancialRecord> {

    // ── Active records only (not soft-deleted) ────────────────────────────────

    @Query("SELECT r FROM FinancialRecord r WHERE r.deletedAt IS NULL")
    Page<FinancialRecord> findAllActive(Pageable pageable);

    @Query("SELECT r FROM FinancialRecord r WHERE r.deletedAt IS NULL AND r.id = :id")
    Optional<FinancialRecord> findActiveById(@Param("id") Long id);

    // ── Dashboard aggregates ──────────────────────────────────────────────────

    @Query("SELECT COALESCE(SUM(r.amount), 0) FROM FinancialRecord r WHERE r.deletedAt IS NULL AND r.type = :type")
    BigDecimal sumByType(@Param("type") Type type);

    @Query("""
        SELECT r.category, COALESCE(SUM(r.amount), 0)
        FROM FinancialRecord r
        WHERE r.deletedAt IS NULL AND r.type = :type
        GROUP BY r.category
        ORDER BY SUM(r.amount) DESC
        """)
    List<Object[]> sumByCategory(@Param("type") Type type);

    // ── Monthly trend (last N months) ────────────────────────────────────────
    @Query("""
        SELECT YEAR(r.date), MONTH(r.date), r.type, COALESCE(SUM(r.amount), 0)
        FROM FinancialRecord r
        WHERE r.deletedAt IS NULL AND r.date >= :since
        GROUP BY YEAR(r.date), MONTH(r.date), r.type
        ORDER BY YEAR(r.date) ASC, MONTH(r.date) ASC
        """)
    List<Object[]> monthlyTrend(@Param("since") LocalDate since);

    // ── Recent activity ───────────────────────────────────────────────────────
    @Query("SELECT r FROM FinancialRecord r WHERE r.deletedAt IS NULL ORDER BY r.createdAt DESC")
    List<FinancialRecord> findRecentActivity(Pageable pageable);
}
