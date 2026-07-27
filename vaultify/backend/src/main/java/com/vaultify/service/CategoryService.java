package com.vaultify.service;

import com.vaultify.entity.Category;
import com.vaultify.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;


    public List<Category> getUserCategories(Long userId){

        return categoryRepository
                .findByUserIdOrderByPinnedDescNameAsc(userId);
    }
}