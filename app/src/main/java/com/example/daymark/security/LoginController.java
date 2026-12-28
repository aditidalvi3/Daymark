package com.example.daymark.security;

import org.springframework.http.MediaType;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class LoginController {

    private static final String PAGE = """
            <!doctype html>
            <html lang="en">
            <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>Daymark</title>
            <style>
              body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1f5c4f;color:#f4fbf6;font-family:system-ui,sans-serif}
              main{width:min(320px,88vw)}
              input,button{box-sizing:border-box;font-size:16px}
              input:not([type]),input[type=password]{width:100%%;padding:12px;margin:6px 0 14px;border:1px solid #cfd2c6;border-radius:8px}
              button{width:100%%;padding:13px;margin-top:14px;border:0;border-radius:8px;background:#c4ee8b;color:#14382f}
              a{color:#c4ee8b}
            </style>
            </head>
            <body><main><h1>daymark</h1>%s</main></body>
            </html>
            """;

    @GetMapping(value = "/login", produces = MediaType.TEXT_HTML_VALUE)
    String login(CsrfToken csrf,
                 @RequestParam(required = false) String error,
                 @RequestParam(required = false) String logout) {
        String message = error != null ? "<p role=\"alert\">Wrong username or password.</p>"
                : logout != null ? "<p>You are signed out.</p>" : "";
        return PAGE.formatted(message + form("/login", csrf, """
                <label for="username">Username</label>
                <input id="username" name="username" autocomplete="username" autocapitalize="none" required>
                <label for="password">Password</label>
                <input id="password" name="password" type="password" autocomplete="current-password" required>
                <label><input type="checkbox" name="remember-me" checked> Keep me signed in</label>
                <button>Sign in</button>
                """));
    }

    @GetMapping(value = "/signout", produces = MediaType.TEXT_HTML_VALUE)
    String signOut(CsrfToken csrf) {
        return PAGE.formatted(form("/logout", csrf, "<button>Sign out</button>")
                + "<p><a href=\"/\">Back to my habits</a></p>");
    }

    private static String form(String action, CsrfToken csrf, String fields) {
        return "<form method=\"post\" action=\"%s\"><input type=\"hidden\" name=\"%s\" value=\"%s\">%s</form>"
                .formatted(action, csrf.getParameterName(), csrf.getToken(), fields);
    }
}
