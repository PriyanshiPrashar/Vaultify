package com.vaultify.repository;

import com.vaultify.entity.OtpCode;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface OtpCodeRepository extends JpaRepository<OtpCode,Long>{

    Optional<OtpCode> findTopByEmailAndUsedFalseOrderByCreatedAtDesc(String email);


    @Modifying
    @Transactional
    @Query("DELETE FROM OtpCode o WHERE o.expiresAt < :time")
    int deleteAllExpiredBefore(LocalDateTime time);
}