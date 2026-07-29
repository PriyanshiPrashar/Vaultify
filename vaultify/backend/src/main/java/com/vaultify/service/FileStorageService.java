package com.vaultify.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;

import java.util.UUID;


@Service
public class FileStorageService {


    private final String ROOT="uploads";


    public String saveFile(
            MultipartFile file,
            Long userId
    ) throws IOException {


        Path userFolder =
                Paths.get(
                        ROOT,
                        "user_"+userId
                );


        Files.createDirectories(userFolder);


        String filename =
                UUID.randomUUID()
                        +"_"
                        +file.getOriginalFilename();


        Path path =
                userFolder.resolve(filename);


        Files.copy(
                file.getInputStream(),
                path,
                StandardCopyOption.REPLACE_EXISTING
        );


        return path.toString();
    }
}