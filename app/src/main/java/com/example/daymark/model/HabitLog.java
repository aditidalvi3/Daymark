package com.example.daymark.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDate;

@Entity
@Table(name = "habit_logs", uniqueConstraints = @UniqueConstraint(columnNames = {"habit_id", "log_date"}))
public class HabitLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "habit_id", nullable = false, length = 64) private String habitId;
    @Column(name = "log_date", nullable = false) private LocalDate date;
    @Column(nullable = false) private boolean done;
    @Column(nullable = false) private double amount;
    @Column(name = "rest_day", nullable = false) private boolean restDay;

    protected HabitLog() {
        // required by JPA
    }

    public HabitLog(String habitId, LocalDate date) {
        this.habitId = habitId;
        this.date = date;
    }

    public void record(boolean done, double amount, boolean restDay) {
        this.done = done;
        this.amount = amount;
        this.restDay = restDay;
    }

    public String getHabitId() { return habitId; }
    public LocalDate getDate() { return date; }
    public boolean isDone() { return done; }
    public double getAmount() { return amount; }
    public boolean isRestDay() { return restDay; }
}
