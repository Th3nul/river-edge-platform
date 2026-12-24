package com.riveredge.api.common;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
@Order(Ordered.LOWEST_PRECEDENCE)
final class ApiProblems {
    private static final Logger LOG = LoggerFactory.getLogger(ApiProblems.class);

    record Issue(String field, String code) {}

    @ExceptionHandler(Exception.class)
    ResponseEntity<ProblemDetail> handle(Exception exception, HttpServletRequest request) throws Exception {
        // Routing failures can occur before a controller is selected. Scope by the API filter.
        if (!(request.getAttribute(RequestCorrelation.KEY) instanceof String id)) throw exception;

        int status = 500;
        HttpHeaders headers = new HttpHeaders();
        if (exception instanceof ErrorResponse error) {
            status = error.getStatusCode().value();
            for (String name : List.of(HttpHeaders.ALLOW, HttpHeaders.ACCEPT, HttpHeaders.ACCEPT_PATCH,
                    HttpHeaders.WWW_AUTHENTICATE, HttpHeaders.RETRY_AFTER)) {
                List<String> values = error.getHeaders().get(name);
                if (values != null) headers.put(name, values);
            }
        } else if (exception instanceof HttpMessageNotReadableException
                || exception instanceof MethodArgumentTypeMismatchException) {
            status = 400;
        }

        String code = switch (status) {
            case 400 -> "BAD_REQUEST";
            case 401 -> "UNAUTHORIZED";
            case 403 -> "FORBIDDEN";
            case 404 -> "NOT_FOUND";
            case 405 -> "METHOD_NOT_ALLOWED";
            case 406 -> "NOT_ACCEPTABLE";
            case 415 -> "UNSUPPORTED_MEDIA_TYPE";
            default -> status >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR";
        };
        HttpStatus known = HttpStatus.resolve(status);
        String title = known == null ? "Request failed" : known.getReasonPhrase();
        ProblemDetail problem = ProblemDetail.forStatus(status);
        problem.setTitle(title);
        problem.setInstance(URI.create("urn:uuid:" + id));
        problem.setDetail(status >= 500 ? "The service could not complete the request." : switch (status) {
            case 404 -> "The requested resource was not found.";
            case 405 -> "This resource does not support the request method.";
            case 415 -> "The request content type is unsupported.";
            case 406 -> "The requested response format is unavailable.";
            default -> "The request could not be processed.";
        });
        if (exception instanceof MethodArgumentNotValidException invalid) {
            code = "VALIDATION_FAILED";
            problem.setDetail("One or more fields are invalid.");
            problem.setProperty("errors", invalid.getBindingResult().getFieldErrors().stream()
                .map(field -> new Issue(field.getField().matches("[A-Za-z][A-Za-z0-9_]{0,63}")
                    ? field.getField() : "input", "INVALID")).distinct().limit(20).toList());
        }
        problem.setType(URI.create("urn:river-edge:problem:" + code));
        problem.setProperty("code", code);
        problem.setProperty("requestId", id);
        if (status >= 500) LOG.error("API request failed with status {}", status);
        return ResponseEntity.status(status).headers(headers)
            .contentType(MediaType.APPLICATION_PROBLEM_JSON).body(problem);
    }
}
