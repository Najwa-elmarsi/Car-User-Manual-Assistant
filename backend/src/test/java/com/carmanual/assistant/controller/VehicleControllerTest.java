package com.carmanual.assistant.controller;

import com.carmanual.assistant.dto.VehicleDto;
import com.carmanual.assistant.exception.GlobalExceptionHandler;
import com.carmanual.assistant.exception.ResourceNotFoundException;
import com.carmanual.assistant.service.VehicleService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(VehicleController.class)
@Import(GlobalExceptionHandler.class)
class VehicleControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private VehicleService vehicleService;

    @Test
    void shouldReturnVehicleList() throws Exception {
        when(vehicleService.getAllVehicles()).thenReturn(List.of(
                new VehicleDto(1L, "Ford", "Escape", 2022, "Hybrid", "SUV", 2, 2, List.of("en", "fr"))
        ));

        mockMvc.perform(get("/api/vehicles"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].brand").value("Ford"))
                .andExpect(jsonPath("$[0].model").value("Escape"))
                .andExpect(jsonPath("$[0].year").value(2022))
                .andExpect(jsonPath("$[0].indexedManuals").value(2));
    }

    @Test
    void shouldReturn404WhenVehicleNotFound() throws Exception {
        when(vehicleService.getVehicleById(999L)).thenThrow(new ResourceNotFoundException("Vehicle not found with id: 999"));

        mockMvc.perform(get("/api/vehicles/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Vehicle not found with id: 999"));
    }
}
