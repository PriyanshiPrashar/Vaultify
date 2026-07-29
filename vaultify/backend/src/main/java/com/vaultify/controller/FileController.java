package com.vaultify.controller;


import com.vaultify.entity.postgres.FileRecord;
import com.vaultify.repository.postgres.FileRecordRepository;

import com.vaultify.service.FileService;
import lombok.RequiredArgsConstructor;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;


import java.nio.file.Path;
import java.nio.file.Paths;


@RestController
@RequestMapping("/api/files")
@CrossOrigin(origins = "http://localhost:63342")
@RequiredArgsConstructor
public class FileController {


    private final FileRecordRepository fileRepository;

    private final FileService fileService;



    // UPLOAD FILE
    @PostMapping("/upload")
    public ResponseEntity<?> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("category") String category
    ){

        FileRecord savedFile =
                fileService.uploadFile(file, category);


        return ResponseEntity.ok(savedFile);
    }





    // DOWNLOAD FILE
    @GetMapping("/download/{id}")
    public ResponseEntity<Resource> download(
            @PathVariable Long id
    ) throws Exception {


        FileRecord file =
                fileRepository.findById(id)
                        .orElseThrow(
                                () -> new RuntimeException("File not found")
                        );


        Path path =
                Paths.get(file.getFilePath());


        Resource resource =
                new UrlResource(path.toUri());


        if(!resource.exists()){
            throw new RuntimeException("File missing from disk");
        }


        return ResponseEntity.ok()
                .contentType(
                        MediaType.parseMediaType(
                                file.getMimeType()
                        )
                )
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\""
                                + file.getOriginalFilename()
                                + "\""
                )
                .body(resource);
    }
}