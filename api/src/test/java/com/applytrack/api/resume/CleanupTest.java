package com.applytrack.api.resume;

import com.applytrack.api.application.ApplicationRepository;
import com.applytrack.api.user.User;
import org.junit.jupiter.api.Test;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import java.util.Optional;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CleanupTest {
    @Mock ResumeRepository repo;
    @Mock FileCleanupRepository queue;
    @Mock ApplicationRepository apps;
    @Mock GridFsTemplate files;
    @InjectMocks ResumeService service;

    @Test void linkedResumeRemainsIntact(){
        var user = new User();
        var resume = new Resume();
        when(repo.findByIdAndUser(2L,user)).thenReturn(Optional.of(resume));
        when(apps.existsByResume(resume)).thenReturn(true);
        assertThatThrownBy(()->service.delete(user,2L)).isInstanceOf(com.applytrack.api.common.ConflictException.class);
        verify(repo,never()).delete(resume);
        verifyNoInteractions(files,queue);
    }

    @Test void unlinkedFileIsQueuedInsteadOfDeletedInline(){
        var user = new User();
        var resume = new Resume();
        resume.setFileId("fixture");
        when(repo.findByIdAndUser(1L,user)).thenReturn(Optional.of(resume));
        service.delete(user,1L);
        verify(queue).save(argThat(task->task.fileId.equals("fixture")));
        verify(repo).delete(resume);
        verifyNoInteractions(files);
    }
}
