package com.riveredge.api.identity;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
final class EnrollmentEligibility {
    static final String PATH = "/api/v1/admin/eligibility";

    record Eligibility(boolean eligible) {}

    @GetMapping(PATH)
    Eligibility eligibility() {
        return new Eligibility(true);
    }
}
