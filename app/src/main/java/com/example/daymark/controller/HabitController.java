package com.example.daymark.controller;

import com.example.daymark.dto.HabitImport;
import com.example.daymark.dto.HabitLogRequest;
import com.example.daymark.dto.HabitRequest;
import com.example.daymark.dto.HabitResponse;
import com.example.daymark.service.HabitService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HabitController {

    private final HabitService service;

    public HabitController(HabitService service) {
        this.service = service;
    }

    /** The browser sends this token back in a header on every change. */
    @GetMapping("/csrf")
    Map<String, String> csrf(CsrfToken token) {
        return Map.of("header", token.getHeaderName(), "token", token.getToken());
    }

    @GetMapping("/habits")
    List<HabitResponse> list() {
        return service.findAll();
    }

    @PostMapping("/habits/import")
    List<HabitResponse> importAll(@Valid @RequestBody HabitImport request) {
        return service.importAll(request);
    }

    /** Creates or updates; the browser chooses the id, so retries are harmless. */
    @PutMapping("/habits/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void save(@PathVariable String id, @Valid @RequestBody HabitRequest request) {
        service.save(id, request);
    }

    @DeleteMapping("/habits/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        service.delete(id);
    }

    @PutMapping("/habits/{id}/logs/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void log(@PathVariable String id, @PathVariable LocalDate date, @Valid @RequestBody HabitLogRequest request) {
        service.log(id, date, request);
    }
}
