package com.example.daymark.dto;

import java.util.List;
import java.util.Map;

/** Same shape the browser uses: definition plus daily history. */
public record HabitResponse(
        String id, String name, String type, String category, int color, String emoji,
        double target, String unit, String notes, String reminder, int minutes,
        HabitRequest.Schedule schedule,
        List<String> days, List<String> restDays, Map<String, Double> counts) {
}
