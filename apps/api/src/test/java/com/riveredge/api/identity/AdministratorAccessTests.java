package com.riveredge.api.identity;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.RestTemplate;

import static org.hamcrest.Matchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(AdministratorAccessTests.Keys.class)
class AdministratorAccessTests {
    private static final String PATH = AdministratorController.PATH;
    private static final String ISSUER = "https://issuer.invalid/auth/v1";
    private static final UUID SUBJECT = UUID.randomUUID();

    @Autowired MockMvc mvc;
    @Autowired ECKey key;
    @MockitoBean AdministratorRegistry registry;

    @TestConfiguration(proxyBeanMethods = false)
    static class Keys {
        @Bean ECKey key() throws Exception {
            return new ECKeyGenerator(Curve.P_256).keyID("fixture").generate();
        }

        @Bean @Primary JwtDecoder fixtureDecoder(ECKey key) {
            var http = new RestTemplate();
            var server = MockRestServiceServer.bindTo(http).build();
            server.expect(ExpectedCount.manyTimes(), requestTo(ISSUER + "/.well-known/jwks.json"))
                .andRespond(withSuccess(new JWKSet(key.toPublicJWK()).toString(), MediaType.APPLICATION_JSON));
            return IdentityTokens.build(ISSUER, http);
        }
    }

    private String signed(String variant) throws Exception {
        var now = Instant.now();
        var claims = new JWTClaimsSet.Builder().issuer(ISSUER).subject(SUBJECT.toString())
            .audience("authenticated").issueTime(Date.from(now.minusSeconds(300)))
            .claim("role", "authenticated").claim("is_anonymous", false)
            .claim("aal", "aal2").claim("amr", List.of(Map.of("method", "totp")));
        if (!variant.equals("missing-exp")) claims.expirationTime(Date.from(now.plusSeconds(300)));
        ECKey signer = key;
        switch (variant) {
            case "expired" -> claims.expirationTime(Date.from(now.minusSeconds(120)));
            case "future" -> claims.notBeforeTime(Date.from(now.plusSeconds(300)));
            case "issuer" -> claims.issuer("https://other.invalid");
            case "audience" -> claims.audience("other");
            case "subject" -> claims.subject("invalid");
            case "role" -> claims.claim("role", "service_role");
            case "anonymous" -> claims.claim("is_anonymous", true);
            case "aal1" -> claims.claim("aal", "aal1");
            case "phone" -> claims.claim("amr", List.of(Map.of("method", "phone")));
            case "signature" -> signer = new ECKeyGenerator(Curve.P_256).generate();
            case "ok", "missing-exp" -> { }
            default -> throw new IllegalArgumentException();
        }
        var token = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.ES256)
            .keyID("fixture").build(), claims.build());
        token.sign(new ECDSASigner(signer));
        return "Bearer " + token.serialize();
    }

    private void denied(String headerValue, int expected) throws Exception {
        var request = get(PATH);
        if (headerValue != null) request.header("Authorization", headerValue);
        var result = mvc.perform(request).andExpect(status().is(expected))
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
            .andExpect(header().string("Cache-Control", containsString("no-store")))
            .andExpect(jsonPath("$.status").value(expected))
            .andExpect(jsonPath("$.code").value(expected == 401 ? "UNAUTHORIZED" : "FORBIDDEN"))
            .andExpect(content().string(not(containsString(SUBJECT.toString()))))
            .andExpect(content().string(not(containsString("private"))));
        String id = result.andReturn().getResponse().getHeader("X-Request-Id");
        UUID.fromString(id);
        result.andExpect(jsonPath("$.requestId").value(id))
            .andExpect(jsonPath("$.instance").value("urn:uuid:" + id));
        if (expected == 401) result.andExpect(header().string("WWW-Authenticate", "Bearer"));
    }

    @Test void requiresBearerHeader() throws Exception {
        denied(null, 401);
        denied("Bearer private", 401);
        verifyNoInteractions(registry);
    }

    @ParameterizedTest
    @ValueSource(strings = {"expired", "future", "missing-exp", "issuer", "audience",
                            "subject", "signature", "role", "anonymous"})
    void rejectsInvalidTokens(String variant) throws Exception {
        denied(signed(variant), 401);
        verifyNoInteractions(registry);
    }

    @ParameterizedTest
    @ValueSource(strings = {"aal1", "phone"})
    void requiresAuthenticator(String variant) throws Exception {
        denied(signed(variant), 403);
        verifyNoInteractions(registry);
    }

    @Test void checksMembershipEveryTime() throws Exception {
        String bearer = signed("ok");
        when(registry.active(ISSUER, SUBJECT)).thenReturn(false, true, false);
        denied(bearer, 403);
        mvc.perform(get(PATH).header("Authorization", bearer))
            .andExpect(status().isOk()).andExpect(jsonPath("$.authorized").value(true))
            .andExpect(header().string("Cache-Control", containsString("no-store")))
            .andExpect(header().doesNotExist("Set-Cookie"));
        denied(bearer, 403);
        verify(registry, times(3)).active(ISSUER, SUBJECT);
    }

    @Test void databaseFailureDeniesAccess() throws Exception {
        when(registry.active(ISSUER, SUBJECT)).thenThrow(new DataAccessResourceFailureException("private"));
        denied(signed("ok"), 403);
    }

    @Test void noImplicitAccessToFutureRoutes() throws Exception {
        mvc.perform(get("/api/v1/admin/unknown").header("Authorization", signed("ok")))
            .andExpect(status().isForbidden());
        verifyNoInteractions(registry);
    }

    @Test void eligibilityCannotUnlockWorkspace() throws Exception {
        String bearer = signed("aal1");
        String path = EnrollmentEligibility.PATH;
        mvc.perform(get(path)).andExpect(status().isUnauthorized());
        when(registry.active(ISSUER, SUBJECT)).thenReturn(false, true, false);
        mvc.perform(get(path).header("Authorization", bearer)).andExpect(status().isForbidden());
        mvc.perform(get(path).header("Authorization", bearer)).andExpect(status().isOk())
            .andExpect(jsonPath("$.eligible").value(true))
            .andExpect(jsonPath("$", aMapWithSize(1)))
            .andExpect(header().string("Cache-Control", containsString("no-store")));
        denied(bearer, 403);
        mvc.perform(get(path).header("Authorization", bearer)).andExpect(status().isForbidden());
        verify(registry, times(3)).active(ISSUER, SUBJECT);
    }

    @Test void eligibilityFailsClosed() throws Exception {
        when(registry.active(ISSUER, SUBJECT)).thenThrow(new DataAccessResourceFailureException("private"));
        mvc.perform(get(EnrollmentEligibility.PATH).header("Authorization", signed("aal1")))
            .andExpect(status().isForbidden()).andExpect(content().string(not(containsString("private"))));
    }
}
