package com.applytrack.api.resume;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import org.bson.types.ObjectId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Entity
class FileCleanup {
    @Id String fileId;
    protected FileCleanup() {}
    FileCleanup(String id) { fileId = id; }
}

interface FileCleanupRepository extends JpaRepository<FileCleanup, String> {}

@Component
@lombok.RequiredArgsConstructor
@lombok.extern.slf4j.Slf4j
class FileCleanupWorker {
    private final FileCleanupRepository queue;
    private final GridFsTemplate files;

    @Scheduled(fixedDelay = 60000)
    public void drain() {
        for (FileCleanup task : queue.findAll()) {
            try {
                files.delete(Query.query(Criteria.where("_id").is(new ObjectId(task.fileId))));
                queue.deleteById(task.fileId);
            } catch (RuntimeException failure) {
                log.warn("Resume cleanup deferred until next run", failure);
            }
        }
    }
}
