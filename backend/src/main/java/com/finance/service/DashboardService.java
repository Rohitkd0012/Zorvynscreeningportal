package com.finance.service;

import com.finance.dto.Dto.*;
import com.finance.entity.FinancialRecord.Type;
import com.finance.repository.FinancialRecordRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
public class DashboardService {

    private final FinancialRecordRepository recordRepo;
    private final RecordService recordService;

    public DashboardService(FinancialRecordRepository recordRepo, RecordService recordService) {
        this.recordRepo = recordRepo;
        this.recordService = recordService;
    }

    public DashboardSummary getSummary() {
        BigDecimal totalIncome   = recordRepo.sumByType(Type.INCOME);
        BigDecimal totalExpenses = recordRepo.sumByType(Type.EXPENSE);
        BigDecimal netBalance    = totalIncome.subtract(totalExpenses);

        var summary = new DashboardSummary();
        summary.setTotalIncome(totalIncome);
        summary.setTotalExpenses(totalExpenses);
        summary.setNetBalance(netBalance);
        summary.setIncomeByCategory(toCategoryTotals(recordRepo.sumByCategory(Type.INCOME)));
        summary.setExpenseByCategory(toCategoryTotals(recordRepo.sumByCategory(Type.EXPENSE)));
        summary.setMonthlyTrends(buildMonthlyTrends());
        summary.setRecentActivity(
                recordRepo.findRecentActivity(PageRequest.of(0, 10))
                          .stream()
                          .map(recordService::toResponse)
                          .toList()
        );
        return summary;
    }

    // ── private helpers ───────────────────────────────────────────────────────

    private List<CategoryTotal> toCategoryTotals(List<Object[]> rows) {
        return rows.stream().map(row -> {
            var ct = new CategoryTotal();
            ct.setCategory((String) row[0]);
            ct.setTotal((BigDecimal) row[1]);
            return ct;
        }).toList();
    }

    private List<MonthlyTrend> buildMonthlyTrends() {
        // Last 6 months
        LocalDate since = LocalDate.now().minusMonths(5).withDayOfMonth(1);
        List<Object[]> rows = recordRepo.monthlyTrend(since);

        // Build a map keyed by year-month for easy merging of income & expense
        Map<String, MonthlyTrend> trendMap = new LinkedHashMap<>();

        for (Object[] row : rows) {
            int year  = ((Number) row[0]).intValue();
            int month = ((Number) row[1]).intValue();
            Type type = Type.valueOf((String) row[2]);
            BigDecimal total = (BigDecimal) row[3];

            String key = year + "-" + String.format("%02d", month);
            MonthlyTrend trend = trendMap.computeIfAbsent(key, k -> {
                var t = new MonthlyTrend();
                t.setYear(year);
                t.setMonth(month);
                t.setIncome(BigDecimal.ZERO);
                t.setExpense(BigDecimal.ZERO);
                return t;
            });

            if (type == Type.INCOME)  trend.setIncome(total);
            else                      trend.setExpense(total);
        }

        return new ArrayList<>(trendMap.values());
    }
}
