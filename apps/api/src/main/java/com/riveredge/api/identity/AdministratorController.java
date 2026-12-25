package com.riveredge.api.identity;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
final class AdministratorController {
    static final String PATH = "/api/v1/admin/me";

    record Access(boolean authorized) {}

    @GetMapping(PATH)
    Access current() {
        return new Access(true);
    }
}
