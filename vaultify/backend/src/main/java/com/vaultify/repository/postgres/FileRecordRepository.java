package com.vaultify.repository.postgres;

import com.vaultify.entity.postgres.FileRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FileRecordRepository extends JpaRepository<FileRecord, Long> {
    Page<FileRecord> findByUserIdOrderByUploadDateDesc(Long userId, Pageable pageable);
    Optional<FileRecord> findByIdAndUserId(Long id, Long userId);
    List<FileRecord> findByUserIdAndCategory(Long userId, String category);
    long countByUserId(Long userId);

//    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(f.fileSize), 0) FROM FileRecord f WHERE f.userId = :userId")
//    long sumFileSizeByUserId(Long userId);
    @Query("SELECT COALESCE(SUM(f.fileSize), 0) FROM FileRecord f WHERE f.userId = :userId")
    long sumFileSizeByUserId(@Param("userId") Long userId);
}
