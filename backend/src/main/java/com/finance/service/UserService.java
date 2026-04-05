package com.finance.service;

import com.finance.dto.Dto.*;
import com.finance.entity.User;
import com.finance.exception.AppException;
import com.finance.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;

    public UserService(UserRepository userRepo, PasswordEncoder encoder) {
        this.userRepo = userRepo;
        this.encoder = encoder;
    }

    public Page<UserResponse> listUsers(int page, int size) {
        return userRepo.findAll(PageRequest.of(page, size)).map(this::toResponse);
    }

    public UserResponse getUserById(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest req) {
        if (userRepo.existsByEmail(req.getEmail())) {
            throw new AppException(HttpStatus.CONFLICT, "Email already in use.");
        }
        User user = User.builder()
                .name(req.getName())
                .email(req.getEmail())
                .password(encoder.encode(req.getPassword()))
                .role(req.getRole())
                .build();
        return toResponse(userRepo.save(user));
    }

    @Transactional
    public UserResponse updateUser(Long id, UpdateUserRequest req) {
        User user = findOrThrow(id);
        if (req.getName()   != null) user.setName(req.getName());
        if (req.getRole()   != null) user.setRole(req.getRole());
        if (req.getStatus() != null) user.setStatus(req.getStatus());
        return toResponse(userRepo.save(user));
    }

    @Transactional
    public void deleteUser(Long id) {
        if (!userRepo.existsById(id)) throw new AppException(HttpStatus.NOT_FOUND, "User not found.");
        userRepo.deleteById(id);
    }

    private User findOrThrow(Long id) {
        return userRepo.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User not found."));
    }

    public UserResponse toResponse(User u) {
        var r = new UserResponse();
        r.setId(u.getId());
        r.setName(u.getName());
        r.setEmail(u.getEmail());
        r.setRole(u.getRole());
        r.setStatus(u.getStatus());
        r.setCreatedAt(u.getCreatedAt());
        return r;
    }
}
