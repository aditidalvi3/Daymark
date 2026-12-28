package com.example.daymark.repository;

import com.example.daymark.model.Habit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HabitRepository extends JpaRepository<Habit, String> {
    List<Habit> findAllByOrderByCreatedAtAscIdAsc();
}
