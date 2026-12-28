package com.example.daymark.security;

import org.springframework.context.event.EventListener;
import org.springframework.security.authentication.event.AuthenticationFailureBadCredentialsEvent;
import org.springframework.security.authentication.event.AuthenticationSuccessEvent;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.WebAuthenticationDetails;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Blocks an address after repeated wrong passwords. Kept in memory, so each replica counts separately. */
@Component
public class LoginAttempts {

    static final int MAX_FAILURES = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private record Failures(int count, Instant expires) {
        boolean expired() {
            return Instant.now().isAfter(expires);
        }
    }

    private final Map<String, Failures> byAddress = new ConcurrentHashMap<>();

    boolean isBlocked(String address) {
        Failures failures = byAddress.get(address);
        return failures != null && !failures.expired() && failures.count() >= MAX_FAILURES;
    }

    @EventListener
    void onFailure(AuthenticationFailureBadCredentialsEvent event) {
        String address = address(event.getAuthentication());
        if (address == null) {
            return;
        }
        byAddress.values().removeIf(Failures::expired);
        byAddress.merge(address, new Failures(1, Instant.now().plus(WINDOW)),
                (old, fresh) -> new Failures(old.count() + 1, fresh.expires()));
    }

    @EventListener
    void onSuccess(AuthenticationSuccessEvent event) {
        String address = address(event.getAuthentication());
        if (address != null) {
            byAddress.remove(address);
        }
    }

    private static String address(Authentication authentication) {
        return authentication.getDetails() instanceof WebAuthenticationDetails details
                ? details.getRemoteAddress() : null;
    }
}
