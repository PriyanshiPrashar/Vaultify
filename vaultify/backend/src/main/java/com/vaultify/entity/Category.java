package com.vaultify.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "categories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    @Column(name="user_id", nullable=false)
    private Long userId;


    @Column(nullable=false,length=80)
    private String name;


    @Column(nullable=false,length=10)
    private String icon;


    @Column(nullable=false,length=20)
    private String color;


    private String description;


    @Column(nullable=false)
    @Builder.Default
    private boolean pinned=false;


    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;


    @PrePersist
    public void onCreate(){
        createdAt=LocalDateTime.now();
        updatedAt=LocalDateTime.now();
    }


    @PreUpdate
    public void onUpdate(){
        updatedAt=LocalDateTime.now();
    }
}