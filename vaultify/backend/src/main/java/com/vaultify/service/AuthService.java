package com.vaultify.service;

import com.vaultify.dto.auth.AuthDtos.*;
import com.vaultify.entity.ActivityLog;
import com.vaultify.entity.Category;
import com.vaultify.entity.User;
import com.vaultify.exception.ApiException;
import com.vaultify.repository.ActivityLogRepository;
import com.vaultify.repository.CategoryRepository;
import com.vaultify.repository.UserRepository;
import com.vaultify.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final List<String[]> DEFAULT_CATEGORIES = List.of(
            new String[]{"Documents", "▤", "var(--cat-blue)"},
            new String[]{"Images", "▧", "var(--cat-teal)"},
            new String[]{"Projects", "◧", "var(--cat-plum)"},
            new String[]{"Personal", "◑", "var(--cat-clay)"},
            new String[]{"Study", "▦", "var(--cat-olive)"}
    );

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ActivityLogRepository activityLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final com.vaultify.security.CustomUserDetailsService userDetailsService;

    @Transactional
    public void signup(SignupRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail().toLowerCase())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(User.Role.ROLE_USER)
                .emailVerified(false)
                .enabled(true)
                .build();
        userRepository.save(user);

        otpService.generateAndSend(user.getEmail());
        log(user.getId(), ActivityLog.ActivityType.SIGNUP, "Account created, awaiting email verification");
    }

    @Transactional
    public void verifyOtp(VerifyOtpRequest request) {
        otpService.verify(request.getEmail(), request.getCode());

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> ApiException.notFound("Account not found."));
        user.setEmailVerified(true);
        userRepository.save(user);

        // Empty vault by design: create the default categories with zero files, nothing else.
        if (categoryRepository.countByUserId(user.getId()) == 0) {

            for (String[] c : DEFAULT_CATEGORIES) {

                Category category = Category.builder()
                        .userId(user.getId())
                        .name(c[0])
                        .icon(c[1])
                        .color(c[2])
                        .build();

                categoryRepository.save(category);
            }
        }
        log(user.getId(), ActivityLog.ActivityType.OTP_VERIFIED, null);
    }

    public void resendOtp(ResendOtpRequest request) {
        if (!userRepository.existsByEmail(request.getEmail())) {
            throw ApiException.notFound("No account found for this email.");
        }
        otpService.generateAndSend(request.getEmail());
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail().toLowerCase())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));

        if (!user.isEmailVerified()) {
            throw ApiException.unauthorized("Please verify your email before logging in.");
        }
        if (!user.isEnabled()) {
            throw ApiException.forbidden("This account has been disabled. Contact support.");
        }

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

        UserDetails userDetails = userDetailsService.loadUserByUsername(request.getEmail());
        String token = jwtService.generateToken(userDetails, request.isRememberMe());

        log(user.getId(), ActivityLog.ActivityType.LOGIN, null);

        return new AuthResponse(token, new UserSummary(user.getId(), user.getFullName(), user.getEmail(), user.getRole().name()));
    }

    private void log(Long userId, ActivityLog.ActivityType type, String detail) {
        activityLogRepository.save(ActivityLog.builder().userId(userId).action(type).detail(detail).build());
    }
}
