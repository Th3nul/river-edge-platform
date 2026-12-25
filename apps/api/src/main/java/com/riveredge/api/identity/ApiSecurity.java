package com.riveredge.api.identity;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;

@Configuration(proxyBeanMethods = false)
class ApiSecurity {
    private static final Logger LOG = LoggerFactory.getLogger(ApiSecurity.class);

    @Bean
    SecurityFilterChain riverEdgeSecurityFilterChain(HttpSecurity http, JwtDecoder decoder,
                                    AdministratorRegistry registry) throws Exception {
        // Stateless bearer headers only. No browser cookies or form login.
        return http.csrf(csrf -> csrf.disable())
            .requestCache(cache -> cache.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((req, res, ex) -> reject(req, res, 401))
                .accessDeniedHandler((req, res, ex) -> reject(req, res, 403)))
            .oauth2ResourceServer(resource -> resource
                .jwt(jwt -> jwt.decoder(decoder))
                .authenticationEntryPoint((req, res, ex) -> problem(req, res, 401))
                .accessDeniedHandler((req, res, ex) -> reject(req, res, 403)))
            .authorizeHttpRequests(routes -> routes
                .requestMatchers(HttpMethod.GET, "/api/v1/status", "/actuator/health",
                    "/actuator/health/liveness", "/actuator/health/readiness").permitAll()
                .requestMatchers(HttpMethod.HEAD, "/api/v1/status").permitAll()
                // This path has no operational data. It never grants workspace access.
                .requestMatchers(HttpMethod.GET, EnrollmentEligibility.PATH).access((auth, context) -> {
                    if (!(auth.get() instanceof JwtAuthenticationToken token) || !token.isAuthenticated()) {
                        return new AuthorizationDecision(false);
                    }
                    var jwt = token.getToken();
                    var level = jwt.getClaims().get("aal");
                    if (!"aal1".equals(level) && !"aal2".equals(level)) {
                        return new AuthorizationDecision(false);
                    }
                    try {
                        return new AuthorizationDecision(registry.active(jwt.getIssuer().toString(),
                            UUID.fromString(jwt.getSubject())));
                    } catch (DataAccessException failure) {
                        LOG.error("Enrollment eligibility unavailable");
                        return new AuthorizationDecision(false);
                    }
                })
                .requestMatchers(HttpMethod.GET, AdministratorController.PATH).access((auth, context) -> {
                    if (!(auth.get() instanceof JwtAuthenticationToken token)
                            || !token.isAuthenticated() || !IdentityTokens.verifiedTotp(token.getToken())) {
                        return new AuthorizationDecision(false);
                    }
                    var jwt = token.getToken();
                    try {
                        return new AuthorizationDecision(registry.active(jwt.getIssuer().toString(),
                            UUID.fromString(jwt.getSubject())));
                    } catch (DataAccessException failure) {
                        LOG.error("Administrator verification unavailable");
                        return new AuthorizationDecision(false);
                    }
                })
                .anyRequest().denyAll())
            .build();
    }

    private static void reject(HttpServletRequest request, HttpServletResponse response, int status)
            throws IOException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if ("/api/v1/status".equals(path) && !"GET".equals(request.getMethod())
                && !"HEAD".equals(request.getMethod())) {
            response.setHeader("Allow", "GET, HEAD");
            problem(request, response, 405);
        } else if (path.startsWith("/api/v1/admin/")) {
            problem(request, response, status);
        } else {
            problem(request, response, 404);
        }
    }

    private static void problem(HttpServletRequest request, HttpServletResponse response, int status)
            throws IOException {
        String id = request.getAttribute("requestId") instanceof String value
            ? UUID.fromString(value).toString() : UUID.randomUUID().toString();
        var reason = HttpStatus.valueOf(status);
        String detail = switch (status) {
            case 401 -> "Authentication is required.";
            case 403 -> "Access is denied.";
            case 405 -> "This resource does not support the request method.";
            default -> "The requested resource was not found.";
        };
        if (status == 401) response.setHeader("WWW-Authenticate", "Bearer");
        response.setStatus(status);
        response.setHeader("X-Request-Id", id);
        response.setHeader("Cache-Control", "no-store");
        response.setContentType("application/problem+json");
        // Only canonical server UUIDs, fixed strings and enum values are interpolated.
        response.getWriter().write("""
            {"type":"urn:river-edge:problem:%1$s","title":"%2$s","status":%3$s,
             "detail":"%4$s","instance":"urn:uuid:%5$s","code":"%1$s","requestId":"%5$s"}
            """.formatted(reason.name(), reason.getReasonPhrase(), Integer.toString(status), detail, id));
    }
}
