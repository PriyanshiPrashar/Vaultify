package com.vaultify.service;


import com.vaultify.entity.postgres.FileRecord;
import com.vaultify.repository.postgres.FileRecordRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;


import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;


@Service
@RequiredArgsConstructor
public class FileService {


    private final FileRecordRepository fileRepository;


    private final String uploadDir = "uploads/";



    public FileRecord uploadFile(
            MultipartFile file,
            String category
    ){

        try {


            // create folder if not exists
            Path folder =
                    Paths.get(uploadDir);


            if(!Files.exists(folder)){
                Files.createDirectories(folder);
            }



            // unique file name
            String storedName =
                    UUID.randomUUID()
                            + "_"
                            + file.getOriginalFilename();



            Path filePath =
                    folder.resolve(storedName);



            // save file physically
            Files.copy(
                    file.getInputStream(),
                    filePath
            );



            // save metadata in database
            FileRecord record =
                    new FileRecord();


            record.setUserId(2L);   // temporary logged-in user


            record.setOriginalFilename(
                    file.getOriginalFilename()
            );




            record.setStoredFilename(
                    storedName
            );


            record.setFilePath(
                    filePath.toString()
            );


            record.setFileSize(
                    file.getSize()
            );


            record.setMimeType(
                    file.getContentType()
            );


            record.setCategory(
                    category
            );


            FileRecord saved = fileRepository.save(record);

            System.out.println("Saved File ID : " + saved.getId());

            return saved;

        }
        catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("File upload failed", e);
        }
        }


}