package com.example.daymark.service;

import com.example.daymark.dto.HabitImport;
import com.example.daymark.dto.HabitLogRequest;
import com.example.daymark.dto.HabitRequest;
import com.example.daymark.dto.HabitResponse;
import com.example.daymark.model.Habit;
import com.example.daymark.model.HabitLog;
import com.example.daymark.repository.HabitLogRepository;
import com.example.daymark.repository.HabitRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class HabitService {

    private final HabitRepository habits;
    private final HabitLogRepository logs;

    public HabitService(HabitRepository habits, HabitLogRepository logs) {
        this.habits = habits;
        this.logs = logs;
    }

    @Transactional(readOnly = true)
    public List<HabitResponse> findAll() {
        Map<String, List<HabitLog>> history = logs.findAll().stream()
                .collect(Collectors.groupingBy(HabitLog::getHabitId));
        return habits.findAllByOrderByCreatedAtAscIdAsc().stream()
                .map(habit -> response(habit, history.getOrDefault(habit.getId(), List.of())))
                .toList();
    }

    public void save(String id, HabitRequest r) {
        if (id.length() > 64) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Habit id is too long");
        }
        Habit habit = habits.findById(id).orElseGet(() -> new Habit(id));
        String days = r.schedule().days().stream().map(String::valueOf).collect(Collectors.joining(","));
        habit.define(r.name(), r.type(), r.category(), r.color(), r.emoji(), r.target(), r.unit(),
                r.notes(), r.reminder(), r.minutes(), r.schedule().type(), r.schedule().times(), days);
        habits.save(habit);
    }

    public void delete(String id) {
        logs.deleteByHabitId(id);
        habits.findById(id).ifPresent(habits::delete);
    }

    public void log(String id, LocalDate date, HabitLogRequest r) {
        if (!habits.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Habit not found");
        }
        HabitLog entry = logs.findByHabitIdAndDate(id, date).orElse(null);
        if (!r.done() && !r.rest() && r.value() == 0) {
            if (entry != null) {
                logs.delete(entry);
            }
            return;
        }
        if (entry == null) {
            entry = new HabitLog(id, date);
        }
        entry.record(r.done(), r.value(), r.rest());
        logs.save(entry);
    }

    /** One-time move of browser data: all or nothing, and only into an empty server. */
    public List<HabitResponse> importAll(HabitImport request) {
        if (habits.count() > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The server already has habits");
        }
        for (HabitImport.Item item : request.habits()) {
            save(item.id(), item.habit());
            item.logs().forEach((date, entry) -> log(item.id(), date, entry));
        }
        return findAll();
    }

    private HabitResponse response(Habit h, List<HabitLog> history) {
        List<String> done = new ArrayList<>();
        List<String> rest = new ArrayList<>();
        Map<String, Double> counts = new LinkedHashMap<>();
        for (HabitLog entry : history) {
            String date = entry.getDate().toString();
            if (entry.isDone()) {
                done.add(date);
            }
            if (entry.isRestDay()) {
                rest.add(date);
            }
            if (entry.getAmount() > 0) {
                counts.put(date, entry.getAmount());
            }
        }
        List<Integer> days = h.getScheduleDays().isEmpty() ? List.of()
                : Arrays.stream(h.getScheduleDays().split(",")).map(Integer::valueOf).toList();
        return new HabitResponse(h.getId(), h.getName(), h.getType(), h.getCategory(), h.getColor(),
                h.getEmoji(), h.getTarget(), h.getUnit(), h.getNotes(), h.getReminder(), h.getMinutes(),
                new HabitRequest.Schedule(h.getScheduleType(), h.getScheduleTimes(), days),
                done, rest, counts);
    }
}
