package com.vaultify.controller;

import com.vaultify.entity.Category;
import com.vaultify.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {


    private final CategoryService categoryService;


    @GetMapping
    public List<Category> getCategories(Authentication authentication){

        System.out.println(
                "Logged user: " + authentication.getName()
        );


        // temporary
        Long userId = 2L;


        return categoryService.getUserCategories(userId);
    }
}