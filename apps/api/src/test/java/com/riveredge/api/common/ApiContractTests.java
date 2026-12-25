package com.riveredge.api.common;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import({ApiContractTests.Fixture.class, ApiContractTests.FixtureSecurity.class})
class ApiContractTests {
    private static final String STATUS = "/api/v1/status";
    private static final String FIXTURE = "/api/v1/test-only";

    @Autowired MockMvc mvc;
    @Autowired RequestCorrelation filter;

    @org.springframework.boot.test.context.TestConfiguration(proxyBeanMethods = false)
    static class FixtureSecurity {
        @org.springframework.context.annotation.Bean
        @org.springframework.core.annotation.Order(0)
        org.springframework.security.web.SecurityFilterChain onlyMvcFixture(
                org.springframework.security.config.annotation.web.builders.HttpSecurity http) throws Exception {
            return http.securityMatcher(FIXTURE)
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(routes -> routes.anyRequest().permitAll()).build();
        }
    }

    @RestController
    static class Fixture {
        record Input(@NotBlank(message = "private constraint") String name) {}

        @PostMapping(value = FIXTURE, consumes = MediaType.APPLICATION_JSON_VALUE)
        void input(@Valid @RequestBody Input input) {}

        @GetMapping(FIXTURE)
        void failure() {
            throw new IllegalStateException("private SELECT * FROM internal_table");
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"untrusted input", "../../private", "aa60d225-4cd0-482f-b29d-fb9c6d77ce81"})
    void statusIsMinimalAndServerControlled(String incoming) throws Exception {
        var result = mvc.perform(get(STATUS).header(RequestCorrelation.HEADER, incoming))
            .andExpect(status().isOk())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
            .andExpect(header().string("Cache-Control", containsString("no-store")))
            .andExpect(jsonPath("$", aMapWithSize(4)))
            .andExpect(jsonPath("$.service").value("river-edge-api"))
            .andExpect(jsonPath("$.apiVersion").value("v1"))
            .andExpect(jsonPath("$.timestamp").value(matchesPattern(".*Z")));
        String id = result.andReturn().getResponse().getHeader(RequestCorrelation.HEADER);
        assertNotEquals(incoming, id);
        assertEquals(4, UUID.fromString(id).version());
        result.andExpect(jsonPath("$.requestId").value(id));
        String json = result.andReturn().getResponse().getContentAsString();
        String timestamp = com.jayway.jsonpath.JsonPath.read(json, "$.timestamp");
        assertEquals(timestamp, Instant.parse(timestamp).toString());
        assertNull(MDC.get(RequestCorrelation.KEY));
    }

    private org.springframework.test.web.servlet.ResultActions problem(RequestBuilder request, int statusCode,
                                                                       String code) throws Exception {
        var result = mvc.perform(request).andExpect(status().is(statusCode))
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
            .andExpect(header().string("Cache-Control", containsString("no-store")))
            .andExpect(jsonPath("$.status").value(statusCode))
            .andExpect(jsonPath("$.code").value(code))
            .andExpect(jsonPath("$.type").value("urn:river-edge:problem:" + code))
            .andExpect(jsonPath("$.title").isNotEmpty())
            .andExpect(jsonPath("$.detail").isNotEmpty())
            .andExpect(content().string(not(containsString("private"))))
            .andExpect(content().string(not(containsString("SELECT"))))
            .andExpect(content().string(not(containsString("java."))))
            .andExpect(jsonPath("$.trace").doesNotExist());
        String id = result.andReturn().getResponse().getHeader(RequestCorrelation.HEADER);
        assertEquals(4, UUID.fromString(id).version());
        return result.andExpect(jsonPath("$.requestId").value(id))
            .andExpect(jsonPath("$.instance").value("urn:uuid:" + id));
    }

    @Test
    void routingAndProtocolErrors() throws Exception {
        problem(get("/api/v1/private?input=private"), 404, "NOT_FOUND");
        problem(post(STATUS), 405, "METHOD_NOT_ALLOWED").andExpect(header().string("Allow", containsString("GET")));
        problem(post(FIXTURE).contentType("text/plain").content("private"), 415, "UNSUPPORTED_MEDIA_TYPE")
            .andExpect(header().string("Accept", containsString("application/json")));
        problem(get(STATUS).accept("text/plain"), 406, "NOT_ACCEPTABLE");
    }

    @Test
    void badInputNeverDisclosesPayloadOrValidatorMessages() throws Exception {
        problem(post(FIXTURE).contentType("application/json").content("{private"), 400, "BAD_REQUEST");
        problem(post(FIXTURE).contentType("application/json").content("{}"), 400, "VALIDATION_FAILED")
            .andExpect(jsonPath("$.errors[0].field").value("name"))
            .andExpect(jsonPath("$.errors[0].code").value("INVALID"));
    }

    @Test
    void internalErrorsAreSanitized() throws Exception {
        problem(get(FIXTURE), 500, "INTERNAL_ERROR");
        assertNull(MDC.get(RequestCorrelation.KEY));
    }

    @Test
    void concurrentRequestsHaveIndependentContext() throws Exception {
        var barrier = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> isolatedRequest(barrier));
            var second = pool.submit(() -> isolatedRequest(barrier));
            assertEquals(2, Set.of(first.get(), second.get()).size());
        }
    }

    private String isolatedRequest(CyclicBarrier barrier) throws Exception {
        var response = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("GET", STATUS), response, (request, ignored) -> {
            try { barrier.await(5, TimeUnit.SECONDS); }
            catch (Exception failure) { throw new AssertionError(failure); }
            assertEquals(response.getHeader(RequestCorrelation.HEADER), MDC.get(RequestCorrelation.KEY));
        });
        assertNull(MDC.get(RequestCorrelation.KEY));
        return response.getHeader(RequestCorrelation.HEADER);
    }

    @Test
    void contextRestoredWhenFilterChainThrows() {
        try (var ignored = MDC.putCloseable(RequestCorrelation.KEY, "outer")) {
            assertThrows(IllegalStateException.class, () -> filter.doFilter(
                new MockHttpServletRequest("GET", STATUS), new MockHttpServletResponse(),
                (req, res) -> { throw new IllegalStateException(); }));
            assertEquals("outer", MDC.get(RequestCorrelation.KEY));
        }
    }

    @Test
    void noBrowserAccessGrantedAndOnlyHealthIsExposed() throws Exception {
        for (String origin : Set.of("http://127.0.0.1:3100", "http://127.0.0.1:3101", "https://example.invalid")) {
            mvc.perform(get(STATUS).header("Origin", origin))
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
            mvc.perform(options(STATUS).header("Origin", origin).header("Access-Control-Request-Method", "GET"))
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        }
        mvc.perform(get("/actuator/health").header("Origin", "http://127.0.0.1:3101"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"))
            .andExpect(jsonPath("$.components").doesNotExist())
            .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        for (String endpoint : Set.of("env", "beans", "configprops", "metrics")) {
            mvc.perform(get("/actuator/" + endpoint)).andExpect(status().isNotFound());
        }
    }
}
