package com.finance.service;

import com.finance.dto.Dto.*;
import com.finance.entity.FinancialRecord;
import com.finance.entity.User;
import com.finance.exception.AppException;
import com.finance.repository.FinancialRecordRepository;
import com.finance.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;

@Service
public class RecordService {

    private final FinancialRecordRepository recordRepo;
    private final UserRepository userRepo;

    public RecordService(FinancialRecordRepository recordRepo, UserRepository userRepo) {
        this.recordRepo = recordRepo;
        this.userRepo = userRepo;
    }

    public Page<RecordResponse> list(RecordFilter filter) {
        Sort sort = filter.getSortDir().equalsIgnoreCase("asc")
                ? Sort.by(filter.getSortBy()).ascending()
                : Sort.by(filter.getSortBy()).descending();
        Pageable pageable = PageRequest.of(filter.getPage(), filter.getSize(), sort);

        Specification<FinancialRecord> spec = (root, query, cb) -> {
            var predicates = new ArrayList<Predicate>();
            predicates.add(cb.isNull(root.get("deletedAt")));       // soft-delete filter
            if (filter.getType()     != null) predicates.add(cb.equal(root.get("type"),     filter.getType()));
            if (filter.getCategory() != null) predicates.add(cb.like(cb.lower(root.get("category")),
                    "%" + filter.getCategory().toLowerCase() + "%"));
            if (filter.getDateFrom() != null) predicates.add(cb.greaterThanOrEqualTo(root.get("date"), filter.getDateFrom()));
            if (filter.getDateTo()   != null) predicates.add(cb.lessThanOrEqualTo(root.get("date"),   filter.getDateTo()));
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return recordRepo.findAll(spec, pageable).map(this::toResponse);
    }

    public RecordResponse getById(Long id) {
        return toResponse(findActiveOrThrow(id));
    }

    @Transactional
    public RecordResponse create(CreateRecordRequest req, String userEmail) {
        User user = userRepo.findByEmail(userEmail)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, "User not found."));
        FinancialRecord record = FinancialRecord.builder()
                .amount(req.getAmount())
                .type(req.getType())
                .category(req.getCategory().trim())
                .date(req.getDate())
                .notes(req.getNotes())
                .createdBy(user)
                .build();
        return toResponse(recordRepo.save(record));
    }

    @Transactional
    public RecordResponse update(Long id, UpdateRecordRequest req) {
        FinancialRecord record = findActiveOrThrow(id);
        if (req.getAmount()   != null) record.setAmount(req.getAmount());
        if (req.getType()     != null) record.setType(req.getType());
        if (req.getCategory() != null) record.setCategory(req.getCategory().trim());
        if (req.getDate()     != null) record.setDate(req.getDate());
        if (req.getNotes()    != null) record.setNotes(req.getNotes());
        return toResponse(recordRepo.save(record));
    }

    @Transactional
    public void softDelete(Long id) {
        FinancialRecord record = findActiveOrThrow(id);
        record.setDeletedAt(LocalDateTime.now());
        recordRepo.save(record);
    }

    // ── helpers ───────────────────────────────────────────────────────────────

    private FinancialRecord findActiveOrThrow(Long id) {
        return recordRepo.findActiveById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Record not found."));
    }

    public RecordResponse toResponse(FinancialRecord r) {
        var dto = new RecordResponse();
        dto.setId(r.getId());
        dto.setAmount(r.getAmount());
        dto.setType(r.getType());
        dto.setCategory(r.getCategory());
        dto.setDate(r.getDate());
        dto.setNotes(r.getNotes());
        dto.setCreatedBy(r.getCreatedBy().getName());
        dto.setCreatedAt(r.getCreatedAt());
        dto.setUpdatedAt(r.getUpdatedAt());
        return dto;
    }
}
