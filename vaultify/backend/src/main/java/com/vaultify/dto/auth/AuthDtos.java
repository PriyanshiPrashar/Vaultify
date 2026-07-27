package com.vaultify.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

public class AuthDtos {

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class SignupRequest {
        @NotBlank(message = "Full name is required")
        private String fullName;

        @NotBlank @Email(message = "Enter a valid email address")
        private String email;

        @NotBlank @Size(min = 8, message = "Password must be at least 8 characters")
        private String password;
    }

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class LoginRequest {
        @NotBlank @Email
        private String email;

        @NotBlank
        private String password;

        private boolean rememberMe;
    }

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class VerifyOtpRequest {
        @NotBlank @Email
        private String email;

        @NotBlank @Size(min = 6, max = 6, message = "Enter the 6-digit code")
        private String code;
    }

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class ResendOtpRequest {
        @NotBlank @Email
        private String email;
    }

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class ChangePasswordRequest {
        @NotBlank
        private String currentPassword;

        @NotBlank @Size(min = 8)
        private String newPassword;
    }

    @Getter @AllArgsConstructor
    public static class AuthResponse {
        private String token;
        private UserSummary user;
    }

    @Getter @AllArgsConstructor
    public static class UserSummary {
        private Long id;
        private String fullName;
        private String email;
        private String role;
    }
}
