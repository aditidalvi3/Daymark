package com.example.daymark.dto;

import jakarta.validation.constraints.PositiveOrZero;

public record HabitLogRequest(boolean done, @PositiveOrZero double value, boolean rest) {
}
