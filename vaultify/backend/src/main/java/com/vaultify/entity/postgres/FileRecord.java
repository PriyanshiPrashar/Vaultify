package com.vaultify.entity.postgres;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Stores ONLY file metadata. The actual file bytes live on disk under
 * app.storage.root-path/user_{userId}/{storedFilename}. Never persist
 * raw file bytes in this table.
 */
@Entity
@Table(name = "file_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FileRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId; // owning user's id (from the MySQL "users" table)

    @Column(nullable = false, length = 255)
    private String originalFilename;

    @Column(nullable = false, length = 255)
    private String storedFilename; // UUID-based name on disk

    @Column(nullable = false, length = 500)
    private String filePath;

    @Column(nullable = false)
    private long fileSize;

    @Column(name = "file_type", nullable = false, length = 150)
    private String mimeType;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(nullable = false)
    @Builder.Default
    private boolean starred = false;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    private LocalDateTime uploadDate;

    private LocalDateTime lastModified;

    @PrePersist
    void onCreate() {
        this.uploadDate = LocalDateTime.now();
        this.lastModified = LocalDateTime.now();
    }

    @PreUpdate
    void onUpdate() {
        this.lastModified = LocalDateTime.now();
    }
}
