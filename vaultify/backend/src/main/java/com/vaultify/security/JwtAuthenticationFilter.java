package com.vaultify.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {


        String authHeader = request.getHeader("Authorization");

        System.out.println("Authorization Header: " + authHeader);


        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            System.out.println("No JWT token found");
            filterChain.doFilter(request, response);
            return;
        }


        String token = authHeader.substring(7);

        String email;

        try {
            email = jwtService.extractEmail(token);
            System.out.println("Email from JWT: " + email);

        } catch (Exception e) {

            System.out.println("Invalid JWT Token: " + e.getMessage());

            filterChain.doFilter(request, response);
            return;
        }


        UserDetails userDetails = null;
        if (email != null &&
                SecurityContextHolder.getContext().getAuthentication() == null) {


            userDetails = userDetailsService.loadUserByUsername(email);


            if (jwtService.isTokenValid(token, userDetails)) {


                UsernamePasswordAuthenticationToken authToken =
                        new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                userDetails.getAuthorities()
                        );


                authToken.setDetails(
                        new WebAuthenticationDetailsSource()
                                .buildDetails(request)
                );


                SecurityContextHolder.getContext()
                        .setAuthentication(authToken);


                System.out.println("JWT Authentication Successful");

            } else {

                System.out.println("JWT Token validation failed");
            }
        }
        System.out.println("TOKEN = " + token);
        System.out.println("EMAIL = " + email);
        System.out.println("USER = " + userDetails.getUsername());
        System.out.println("AUTHORITIES = " + userDetails.getAuthorities());
        System.out.println("EMAIL FROM TOKEN: " + email);
        System.out.println("AUTHORITIES: " + userDetails.getAuthorities());

        filterChain.doFilter(request, response);
    }
}