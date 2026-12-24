package com.riveredge.api.common;

import java.time.Instant;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RestController;

@RestController
final class StatusController {

    record Status(String service, String apiVersion, String timestamp, String requestId) {}

    @GetMapping(value = "/api/v1/status", produces = MediaType.APPLICATION_JSON_VALUE)
    Status status(@RequestAttribute(RequestCorrelation.KEY) String requestId) {
        return new Status("river-edge-api", "v1", Instant.now().toString(), requestId);
    }
}
