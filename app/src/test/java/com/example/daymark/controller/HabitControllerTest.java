package com.example.daymark.controller;

import com.example.daymark.repository.HabitLogRepository;
import com.example.daymark.repository.HabitRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser
class HabitControllerTest {

    private static final String HABIT = """
            {"name":"Read","type":"check","category":"Anytime","color":1,"emoji":"x","target":1,"unit":"",
             "notes":"","reminder":"","minutes":25,"schedule":{"type":"daily","times":3,"days":[1,2]}}
            """;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private HabitRepository habits;

    @Autowired
    private HabitLogRepository logs;

    // Other test classes share this in-memory database.
    @BeforeEach
    void emptyDatabase() {
        logs.deleteAll();
        habits.deleteAll();
    }

    @Test
    void saveLogListAndDelete() throws Exception {
        mockMvc.perform(put("/api/habits/h1").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(HABIT))
                .andExpect(status().isNoContent());
        mockMvc.perform(put("/api/habits/h1/logs/2026-12-24").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"done\":true,\"value\":0,\"rest\":false}"))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/habits"))
                .andExpect(jsonPath("$[0].name").value("Read"))
                .andExpect(jsonPath("$[0].days[0]").value("2026-12-24"));
        mockMvc.perform(delete("/api/habits/h1").with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/habits")).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void changesNeedCsrfToken() throws Exception {
        mockMvc.perform(put("/api/habits/h2").contentType(MediaType.APPLICATION_JSON).content(HABIT))
                .andExpect(status().isForbidden());
    }
}
