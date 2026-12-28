package com.example.daymark.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "habits")
public class Habit {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 48) private String name;
    @Column(nullable = false, length = 10) private String type;
    @Column(nullable = false, length = 10) private String category;
    @Column(nullable = false) private int color;
    @Column(nullable = false, length = 8) private String emoji;
    @Column(nullable = false) private double target;
    @Column(nullable = false, length = 15) private String unit;
    @Column(nullable = false, length = 80) private String notes;
    @Column(nullable = false, length = 5) private String reminder;
    @Column(nullable = false) private int minutes;
    @Column(name = "schedule_type", nullable = false, length = 10) private String scheduleType;
    @Column(name = "schedule_times", nullable = false) private int scheduleTimes;
    @Column(name = "schedule_days", nullable = false, length = 20) private String scheduleDays;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected Habit() {
        // required by JPA
    }

    public Habit(String id) {
        this.id = id;
    }

    public void define(String name, String type, String category, int color, String emoji, double target,
                       String unit, String notes, String reminder, int minutes,
                       String scheduleType, int scheduleTimes, String scheduleDays) {
        this.name = name;
        this.type = type;
        this.category = category;
        this.color = color;
        this.emoji = emoji;
        this.target = target;
        this.unit = unit;
        this.notes = notes;
        this.reminder = reminder;
        this.minutes = minutes;
        this.scheduleType = scheduleType;
        this.scheduleTimes = scheduleTimes;
        this.scheduleDays = scheduleDays;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getType() { return type; }
    public String getCategory() { return category; }
    public int getColor() { return color; }
    public String getEmoji() { return emoji; }
    public double getTarget() { return target; }
    public String getUnit() { return unit; }
    public String getNotes() { return notes; }
    public String getReminder() { return reminder; }
    public int getMinutes() { return minutes; }
    public String getScheduleType() { return scheduleType; }
    public int getScheduleTimes() { return scheduleTimes; }
    public String getScheduleDays() { return scheduleDays; }
}
