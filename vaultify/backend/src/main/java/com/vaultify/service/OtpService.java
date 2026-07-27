package com.vaultify.service;

import com.vaultify.entity.OtpCode;
import com.vaultify.exception.ApiException;
import com.vaultify.repository.OtpCodeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class OtpService {

    private final OtpCodeRepository otpCodeRepository;
    private final JavaMailSender mailSender;
    private final SecureRandom random = new SecureRandom();

    @Value("${app.otp.expiration-minutes}")
    private int expirationMinutes;

    public void generateAndSend(String email) {
        String code = String.format("%06d", random.nextInt(1_000_000));

        OtpCode otp = OtpCode.builder()
                .email(email)
                .code(code)
                .expiresAt(LocalDateTime.now().plusMinutes(expirationMinutes))
                .used(false)
                .build();
        otpCodeRepository.save(otp);

        sendEmail(email, code);
    }

    private void sendEmail(String email, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Your Vaultify verification code");
        message.setText("Your verification code is " + code + ". It expires in " + expirationMinutes + " minutes.\n\n"
                + "If you didn't request this, you can safely ignore this email.");
        try {
            mailSender.send(message);
        } catch (Exception ex) {
            // In local/dev environments without SMTP configured, don't fail signup —
            // log so the code is still visible to the developer.
            System.out.println("[Vaultify] Could not send OTP email (check spring.mail.* config). Code for "
                    + email + " is " + code);
        }
    }

    public void verify(String email, String code) {
        OtpCode otp = otpCodeRepository.findTopByEmailAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> ApiException.badRequest("No pending verification for this email."));

        if (otp.isExpired()) {
            throw ApiException.badRequest("This code has expired. Request a new one.");
        }
        if (!otp.getCode().equals(code)) {
            throw ApiException.badRequest("Incorrect verification code.");
        }
        otp.setUsed(true);
        otpCodeRepository.save(otp);
    }
}
