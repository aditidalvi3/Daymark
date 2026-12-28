package com.example.daymark.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record HabitRequest(
        @NotBlank @Size(max = 48) String name,
        @NotNull @Pattern(regexp = "check|measure|timer|quit") String type,
        @NotNull @Pattern(regexp = "Anytime|Morning|Afternoon|Evening") String category,
        @Min(0) @Max(5) int color,
        @NotNull @Size(max = 8) String emoji,
        @Positive double target,
        @NotNull @Size(max = 15) String unit,
        @NotNull @Size(max = 80) String notes,
        @NotNull @Pattern(regexp = "|\\d{2}:\\d{2}") String reminder,
        @Min(1) @Max(180) int minutes,
        @NotNull @Valid Schedule schedule) {

    public record Schedule(
            @NotNull @Pattern(regexp = "daily|weekdays|weekly") String type,
            @Min(1) @Max(7) int times,
            @NotNull @Size(max = 7) List<@NotNull @Min(0) @Max(6) Integer> days) {
    }
}
