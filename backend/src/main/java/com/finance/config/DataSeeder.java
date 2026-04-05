package com.finance.config;

import com.finance.entity.User;
import com.finance.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedAdmin(UserRepository userRepo, PasswordEncoder encoder) {
        return args -> {
            boolean adminExists = userRepo.findAll().stream()
                    .anyMatch(u -> u.getRole() == User.Role.ADMIN);

            if (!adminExists) {
                User admin = User.builder()
                        .name("Admin User")
                        .email("admin@finance.local")
                        .password(encoder.encode("admin123"))
                        .role(User.Role.ADMIN)
                        .status(User.Status.ACTIVE)
                        .build();
                userRepo.save(admin);
                System.out.println("✅ Seeded default admin: admin@finance.local / admin123");
            }
        };
    }
}
