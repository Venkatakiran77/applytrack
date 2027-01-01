package com.applytrack.api.application;

import com.applytrack.api.application.dto.*;
import com.applytrack.api.common.ResourceNotFoundException;
import com.applytrack.api.jd.JobDescriptionRepository;
import com.applytrack.api.jd.MatchService; // 1. Import MatchService
import com.applytrack.api.jd.dto.MatchRequest; // 2. Import MatchRequest
import com.applytrack.api.resume.Resume;
import com.applytrack.api.resume.ResumeService;
import com.applytrack.api.user.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
@Transactional
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final JobDescriptionRepository jdRepository;
    private final ResumeService resumeService;
    private final MatchService matchService;

    public ApplicationResponse create(String email, ApplicationRequest req) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (req.jobUrl() != null && !req.jobUrl().isBlank()
                && applicationRepository.existsByUserAndJobUrlAndCompanyIgnoreCaseAndRoleIgnoreCase(
                    user, req.jobUrl().trim(), req.company().trim(), req.role().trim())) {
            throw new com.applytrack.api.common.ConflictException(
                    "This posting is already tracked. Update the existing application or clear the URL to record another attempt.");
        }
        JobApplication app = JobApplication.builder()
                .user(user)

                .build();
        apply(user, app, req);
        app.moveTo(Boolean.TRUE.equals(req.savedOnly()) ? ApplicationStatus.SAVED : ApplicationStatus.APPLIED);
        JobApplication savedApp = applicationRepository.save(app);

        // 4. Automatically trigger matching if job description text (jdText) is provided
        if (req.jdText() != null && !req.jdText().isBlank()) {
            matchService.match(email, savedApp.getId(), new MatchRequest(req.jdText()));
        }

        return ApplicationResponse.from(savedApp);
    }

    @Transactional(readOnly = true)
    public Page<ApplicationResponse> list(String email, ApplicationStatus status, Pageable pageable) {
        Page<JobApplication> page = (status == null)
                ? applicationRepository.findByUserEmail(email, pageable)
                : applicationRepository.findByUserEmailAndStatus(email, status, pageable);
        return page.map(ApplicationResponse::from);
    }

    @Transactional(readOnly = true)
    public ApplicationResponse get(String email, Long id) {
        return ApplicationResponse.from(findOwned(email, id));
    }

    public ApplicationResponse update(String email, Long id, ApplicationRequest req) {
        JobApplication app = findOwned(email, id);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Long previousResume = app.getResume() == null ? null : app.getResume().getId();
        apply(user, app, req);
        if (req.jdText() != null && !req.jdText().isBlank()) {
            matchService.match(email, app.getId(), new MatchRequest(req.jdText()));
        } else if (!java.util.Objects.equals(previousResume, req.resumeId())) {
            jdRepository.findByApplicationId(app.getId())
                    .map(com.applytrack.api.jd.JobDescriptionDoc::getRawText)
                    .filter(text -> !text.isBlank())
                    .ifPresent(text -> matchService.match(email, app.getId(), new MatchRequest(text)));
        }

        return ApplicationResponse.from(app);
    }

    public ApplicationResponse updateStatus(String email, Long id, StatusUpdateRequest req) {
        JobApplication app = findOwned(email, id);
        app.moveTo(req.status());
        return ApplicationResponse.from(app);
    }

    private JobApplication findOwned(String email, Long id) {
        return applicationRepository.findByIdAndUserEmail(id, email)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
    }

    private void apply(User user, JobApplication app, ApplicationRequest req) {
        app.setCompany(req.company().trim());
        app.setRole(req.role().trim());
        app.setJobUrl(req.jobUrl() == null ? null : req.jobUrl().trim());

        Resume resume = req.resumeId() == null ? null : resumeService.getOwned(user, req.resumeId());
        app.setResume(resume);
        app.setResumeVersion(resume != null ? resume.getName() : null);

        app.setAppliedOn(req.appliedOn() != null ? req.appliedOn() : LocalDate.now());
        app.setNotes(req.notes());
    }

    public void delete(String email, Long id) {
        applicationRepository.delete(findOwned(email, id));
        jdRepository.deleteByApplicationId(id);
    }
}