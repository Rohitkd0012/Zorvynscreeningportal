package com.finance.dto;

import com.finance.entity.FinancialRecord.Type;
import com.finance.entity.User.Role;
import com.finance.entity.User.Status;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

// ── Auth ──────────────────────────────────────────────────────────────────────

public class Dto {

    @Data
    public static class LoginRequest {
        @NotBlank @Email
        private String email;
        @NotBlank @Size(min = 6)
        private String password;
    }

    @Data
    public static class AuthResponse {
        private String token;
        private UserResponse user;
    }

    // ── User ─────────────────────────────────────────────────────────────────

    @Data
    public static class CreateUserRequest {
        @NotBlank
        private String name;
        @NotBlank @Email
        private String email;
        @NotBlank @Size(min = 6, message = "Password must be at least 6 characters")
        private String password;
        @NotNull
        private Role role;
    }

    @Data
    public static class UpdateUserRequest {
        private String name;
        private Role role;
        private Status status;
    }

    @Data
    public static class UserResponse {
        private Long id;
        private String name;
        private String email;
        private Role role;
        private Status status;
        private LocalDateTime createdAt;
    }

    // ── Financial Record ──────────────────────────────────────────────────────

    @Data
    public static class CreateRecordRequest {
        @NotNull @Positive(message = "Amount must be positive")
        private BigDecimal amount;
        @NotNull
        private Type type;
        @NotBlank
        private String category;
        @NotNull
        private LocalDate date;
        private String notes;
    }

    @Data
    public static class UpdateRecordRequest {
        @Positive
        private BigDecimal amount;
        private Type type;
        private String category;
        private LocalDate date;
        private String notes;
    }

    @Data
    public static class RecordResponse {
        private Long id;
        private BigDecimal amount;
        private Type type;
        private String category;
        private LocalDate date;
        private String notes;
        private String createdBy;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    // ── Filters ───────────────────────────────────────────────────────────────

    @Data
    public static class RecordFilter {
        private Type type;
        private String category;
        private LocalDate dateFrom;
        private LocalDate dateTo;
        private int page = 0;
        private int size = 20;
        private String sortBy = "date";
        private String sortDir = "desc";
    }

    // ── Dashboard ─────────────────────────────────────────────────────────────

    @Data
    public static class DashboardSummary {
        private BigDecimal totalIncome;
        private BigDecimal totalExpenses;
        private BigDecimal netBalance;
        private List<CategoryTotal> incomeByCategory;
        private List<CategoryTotal> expenseByCategory;
        private List<MonthlyTrend> monthlyTrends;
        private List<RecordResponse> recentActivity;
    }

    @Data
    public static class CategoryTotal {
        private String category;
        private BigDecimal total;
    }

    @Data
    public static class MonthlyTrend {
        private int year;
        private int month;
        private BigDecimal income;
        private BigDecimal expense;
    }

    // ── Error ─────────────────────────────────────────────────────────────────

    @Data
    public static class ErrorResponse {
        private int status;
        private String message;
        private Map<String, String> fieldErrors;
        private LocalDateTime timestamp = LocalDateTime.now();

        public ErrorResponse(int status, String message) {
            this.status = status;
            this.message = message;
        }

        public ErrorResponse(int status, String message, Map<String, String> fieldErrors) {
            this.status = status;
            this.message = message;
            this.fieldErrors = fieldErrors;
        }
    }
}
