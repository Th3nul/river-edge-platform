package com.riveredge.api.identity;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.web.client.RestTemplate;

@Configuration(proxyBeanMethods = false)
class IdentityTokens {
    @Bean
    JwtDecoder riverDecoder(Environment environment) {
        String issuer = environment.getProperty("river.auth.issuer", "");
        if (issuer.isBlank()) {
            return token -> { throw new BadJwtException("Authentication unavailable"); };
        }
        if (!issuer.matches("https://[a-z0-9]{20}\\.supabase\\.co/auth/v1")) {
            throw new IllegalStateException("Invalid hosted authentication issuer");
        }
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        return build(issuer, new RestTemplate(factory));
    }

    static JwtDecoder build(String issuer, RestTemplate http) {
        var decoder = NimbusJwtDecoder.withJwkSetUri(issuer + "/.well-known/jwks.json")
            .restOperations(http)
            .jwsAlgorithm(SignatureAlgorithm.ES256)
            .build();
        decoder.setJwtValidator(jwt -> valid(jwt, issuer, Instant.now())
            ? OAuth2TokenValidatorResult.success()
            : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token")));
        return token -> {
            try {
                return decoder.decode(token);
            } catch (RuntimeException rejected) {
                throw new BadJwtException("Token rejected");
            }
        };
    }

    private static boolean valid(Jwt jwt, String issuer, Instant now) {
        var claims = jwt.getClaims();
        var subject = jwt.getSubject();
        return issuer.equals(String.valueOf(claims.get("iss")))
            && jwt.getAudience() != null && jwt.getAudience().contains("authenticated")
            && "authenticated".equals(claims.get("role"))
            && Boolean.FALSE.equals(claims.get("is_anonymous"))
            && jwt.getExpiresAt() != null && jwt.getExpiresAt().isAfter(now)
            && jwt.getIssuedAt() != null && !jwt.getIssuedAt().isAfter(now.plusSeconds(30))
            && jwt.getIssuedAt().isBefore(jwt.getExpiresAt())
            && (jwt.getNotBefore() == null || !jwt.getNotBefore().isAfter(now))
            && subject != null && UUID.fromString(subject).toString().equalsIgnoreCase(subject);
    }

    static boolean verifiedTotp(Jwt jwt) {
        return "aal2".equals(jwt.getClaims().get("aal"))
            && jwt.getClaims().get("amr") instanceof List<?> methods
            && methods.stream().anyMatch(item -> item instanceof Map<?, ?> method
                && "totp".equals(method.get("method")));
    }
}
