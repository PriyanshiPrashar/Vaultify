package com.vaultify.repository;

import com.vaultify.entity.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface MessageRepository extends JpaRepository<Message, Long> {
    Page<Message> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);
    Page<Message> findByUserIdAndContentContainingIgnoreCaseOrderByCreatedAtDesc(Long userId, String term, Pageable pageable);
    Optional<Message> findByIdAndUserId(Long id, Long userId);
}
