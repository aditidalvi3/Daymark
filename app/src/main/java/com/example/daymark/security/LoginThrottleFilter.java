package com.example.daymark.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/** Rejects password attempts from a blocked address before the password is checked. */
class LoginThrottleFilter extends OncePerRequestFilter {

    private final LoginAttempts attempts;

    LoginThrottleFilter(LoginAttempts attempts) {
        this.attempts = attempts;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        boolean formAttempt = "POST".equals(request.getMethod())
                && request.getRequestURI().equals(request.getContextPath() + "/login");
        boolean basicAttempt = request.getHeader("Authorization") != null;
        if ((formAttempt || basicAttempt) && attempts.isBlocked(request.getRemoteAddr())) {
            response.setStatus(429);
            response.setContentType("text/plain");
            response.getWriter().write("Too many attempts. Try again in 15 minutes.");
            return;
        }
        chain.doFilter(request, response);
    }
}
