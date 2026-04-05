package com.finance.service;

import com.finance.dto.Dto.*;
import com.finance.entity.User;
import com.finance.exception.AppException;
import com.finance.repository.UserRepository;
import com.finance.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class AuthService {

    private final AuthenticationManager authManager;
    private final UserRepository userRepo;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder encoder;

    public AuthService(AuthenticationManager authManager,
                       UserRepository userRepo,
                       JwtUtil jwtUtil,
                       PasswordEncoder encoder) {
        this.authManager = authManager;
        this.userRepo = userRepo;
        this.jwtUtil = jwtUtil;
        this.encoder = encoder;
    }

    public AuthResponse login(LoginRequest req) {
        try {
            authManager.authenticate(
                    new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));
        } catch (BadCredentialsException e) {
            throw new AppException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        } catch (DisabledException e) {
            throw new AppException(HttpStatus.FORBIDDEN, "Account is inactive.");
        }

        User user = userRepo.findByEmail(req.getEmail()).orElseThrow();

        String token = jwtUtil.generate(user.getEmail(), Map.of(
                "userId", user.getId(),
                "role", user.getRole().name(),
                "name", user.getName()
        ));

        var response = new AuthResponse();
        response.setToken(token);
        response.setUser(toUserResponse(user));
        return response;
    }

    public UserResponse toUserResponse(User user) {
        var r = new UserResponse();
        r.setId(user.getId());
        r.setName(user.getName());
        r.setEmail(user.getEmail());
        r.setRole(user.getRole());
        r.setStatus(user.getStatus());
        r.setCreatedAt(user.getCreatedAt());
        return r;
    }
}
