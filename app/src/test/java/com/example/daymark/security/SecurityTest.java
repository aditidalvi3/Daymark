package com.example.daymark.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.authenticated;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.unauthenticated;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrlPattern;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void apiAndMetricsNeedLogin() throws Exception {
        mockMvc.perform(get("/api/habits")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/actuator/prometheus").accept(MediaType.TEXT_PLAIN))
                .andExpect(status().is3xxRedirection());
    }

    @Test
    void pageRedirectsToLogin() throws Exception {
        mockMvc.perform(get("/").accept(MediaType.TEXT_HTML))
                .andExpect(redirectedUrlPattern("**/login"));
    }

    @Test
    void loginPageAndHealthArePublic() throws Exception {
        mockMvc.perform(get("/login")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void formLoginWorks() throws Exception {
        mockMvc.perform(formLogin().user("tester").password("test-password"))
                .andExpect(authenticated())
                .andExpect(redirectedUrl("/"));
        mockMvc.perform(formLogin().user("tester").password("wrong"))
                .andExpect(unauthenticated());
    }

    @Test
    void basicAuthWorksForScripts() throws Exception {
        mockMvc.perform(get("/api/habits").with(httpBasic("tester", "test-password")))
                .andExpect(status().isOk());
        mockMvc.perform(put("/api/habits/script").with(httpBasic("tester", "test-password"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"From a script","type":"check","category":"Anytime","color":0,"emoji":"x",
                                 "target":1,"unit":"","notes":"","reminder":"","minutes":25,
                                 "schedule":{"type":"daily","times":3,"days":[]}}
                                """))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/habits").with(httpBasic("tester", "wrong")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void repeatedWrongPasswordsAreBlocked() throws Exception {
        for (int i = 0; i < LoginAttempts.MAX_FAILURES; i++) {
            mockMvc.perform(get("/api/habits").with(httpBasic("tester", "wrong")).with(request -> {
                request.setRemoteAddr("10.0.0.9");
                return request;
            })).andExpect(status().isUnauthorized());
        }
        mockMvc.perform(get("/api/habits").with(httpBasic("tester", "test-password")).with(request -> {
            request.setRemoteAddr("10.0.0.9");
            return request;
        })).andExpect(status().isTooManyRequests());
    }
}
