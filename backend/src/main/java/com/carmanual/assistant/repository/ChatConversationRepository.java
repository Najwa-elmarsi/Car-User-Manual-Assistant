package com.carmanual.assistant.repository;

import com.carmanual.assistant.entity.ChatConversation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChatConversationRepository extends JpaRepository<ChatConversation, Long> {
    List<ChatConversation> findAllByOrderByUpdatedAtDesc();
    List<ChatConversation> findByVehicleIdOrderByUpdatedAtDesc(Long vehicleId);
}
