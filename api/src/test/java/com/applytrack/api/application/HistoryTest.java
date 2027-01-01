package com.applytrack.api.application;

import com.applytrack.api.resume.Resume;
import com.applytrack.api.resume.ResumeRepository;
import com.applytrack.api.user.User;
import com.applytrack.api.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import static com.applytrack.api.application.ApplicationStatus.*;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class HistoryTest {
    @Autowired ApplicationRepository apps;
    @Autowired UserRepository users;
    @Autowired ResumeRepository resumes;

    @Test void excludeSavedAndKeepHistoricalResponses() {
        User user = users.save(User.builder().email("history@example.org").passwordHash("fixture").build());
        Resume resume = new Resume();
        resume.setUser(user);
        resume.setName("Backend");
        resumes.save(resume);
        for (ApplicationStatus stage : List.of(SAVED, APPLIED, INTERVIEW)) {
            var app = JobApplication.builder().user(user).company("Demo").role("Dev").resume(resume).build();
            app.moveTo(stage);
            if (stage == INTERVIEW) {
                app.moveTo(REJECTED);
                assertThat(app.getStageHistory()).contains("INTERVIEW", "REJECTED");
            }
            apps.save(app);
        }
        var stats = apps.resumeStats(user,List.of(SCREENING,INTERVIEW,OFFER)).getFirst();
        assertThat(stats.applied()).isEqualTo(2);
        assertThat(stats.responses()).isEqualTo(1);
        assertThat(apps.resumeLinks(user)).hasSize(2);
        assertThat(apps.countStages(user)).hasSize(3);
    }
}
