package com.vaultify;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class VaultifyApplication {

    public static void main(String[] args) {
        SpringApplication.run(VaultifyApplication.class, args);
    }
}