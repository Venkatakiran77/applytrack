package com.applytrack.api.application;

import com.applytrack.api.resume.Resume;
import com.applytrack.api.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "job_applications", indexes = {
        @Index(name = "idx_app_user_status", columnList = "user_id, status")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class JobApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private String company;

    @Column(nullable = false)
    private String role;

    private String jobUrl;
    private String resumeVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ApplicationStatus status;

    private LocalDate appliedOn;

    @Column(nullable = false)
    private Instant lastUpdated;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean followUpNeeded;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resume_id")
    private Resume resume;

    private Instant firstRespondedAt;
    @Column(columnDefinition = "TEXT")
    private String stageHistory;

    public void moveTo(ApplicationStatus next) {
        if (next == status) return;
        Instant now = Instant.now();
        if (stageHistory == null && status != null) stageHistory = "Existing " + status;
        if (firstRespondedAt == null && (responded(status) || responded(next)))
            firstRespondedAt = responded(status) && lastUpdated != null ? lastUpdated : now;
        stageHistory = (stageHistory == null ? "" : stageHistory + "\n") + now + " " + next;
        if (status == ApplicationStatus.SAVED && next != ApplicationStatus.SAVED)
            appliedOn = LocalDate.now();
        status = next;
    }

    private static boolean responded(ApplicationStatus stage) {
        return stage == ApplicationStatus.SCREENING || stage == ApplicationStatus.INTERVIEW
                || stage == ApplicationStatus.OFFER;
    }

    @PrePersist @PreUpdate
    void touch() {
        lastUpdated = Instant.now();
        followUpNeeded = false; // any real edit by the user clears the flag
    }
}