package com.carmanual.assistant.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PdfTextCleanerTest {

    private PdfTextCleaner cleaner;

    @BeforeEach
    void setUp() {
        cleaner = new PdfTextCleaner();
    }

    @Test
    void shouldCleanControlCharsAndRejoinHyphenatedWordsWhilePreservingSpecs() {
        String raw = "WARNING:\u0007 Check engine oil mainte-\nnance every 10,000 miles.\r\n\r\n\r\n"
                + "Recommended grade:   SAE 5W-30   at 32 psi (2.2 bar).";

        String cleaned = cleaner.clean(raw);

        assertThat(cleaned).contains("WARNING: Check engine oil maintenance every 10,000 miles.");
        assertThat(cleaned).contains("SAE 5W-30");
        assertThat(cleaned).contains("32 psi (2.2 bar)");
        assertThat(cleaned).doesNotContain("\u0007");
        assertThat(cleaned).doesNotContain("\n\n\n");
    }

    @Test
    void shouldDetectSectionHeadingIgnoringPageNumbers() {
        String page = "245\nMaintenance and Schedules\nChange the engine oil and filter regularly.";
        assertThat(cleaner.detectSectionHeading(page)).isEqualTo("Maintenance and Schedules");
    }

    @Test
    void shouldHandleBlankInputGracefully() {
        assertThat(cleaner.clean("   ")).isEmpty();
        assertThat(cleaner.detectSectionHeading("")).isEqualTo("General");
    }
}
