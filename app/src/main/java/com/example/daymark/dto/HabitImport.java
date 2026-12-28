package com.example.daymark.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record HabitImport(@NotNull @Size(max = 500) List<@NotNull @Valid Item> habits) {

    public record Item(
            @NotBlank @Size(max = 64) String id,
            @NotNull @Valid HabitRequest habit,
            @NotNull Map<LocalDate, @Valid HabitLogRequest> logs) {
    }
}
