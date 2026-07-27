package com.vaultify.scheduler;

import com.vaultify.repository.OtpCodeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class OtpCleanupScheduler {

    private final OtpCodeRepository otpCodeRepository;


    @Scheduled(fixedRate = 60000)
    public void purgeExpiredCodes() {

        int deleted = otpCodeRepository.deleteAllExpiredBefore(
                LocalDateTime.now()
        );

        System.out.println("Expired OTP deleted: " + deleted);
    }
}
