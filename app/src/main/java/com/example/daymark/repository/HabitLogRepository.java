package com.example.daymark.repository;

import com.example.daymark.model.HabitLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface HabitLogRepository extends JpaRepository<HabitLog, Long> {
    Optional<HabitLog> findByHabitIdAndDate(String habitId, LocalDate date);

    void deleteByHabitId(String habitId);
}
