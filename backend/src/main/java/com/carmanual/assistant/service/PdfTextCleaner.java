package com.carmanual.assistant.service;

import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

/**
 * Cleans raw text extracted from automotive PDF manuals while preserving critical
 * technical figures (oil grades, pressures, intervals), warning keywords, and table lines.
 */
@Component
public class PdfTextCleaner {

    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]");
    private static final Pattern HYPHENATED_LINE_BREAK = Pattern.compile("(?<=\\p{L})-\\s*\\r?\\n\\s*(?=\\p{L})");
    private static final Pattern MULTIPLE_SPACES = Pattern.compile("[ \\t]{2,}");
    private static final Pattern EXCESSIVE_NEWLINES = Pattern.compile("\\n{3,}");

    public String clean(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            return "";
        }

        String text = rawText.replace("\r\n", "\n").replace("\r", "\n");
        // Remove invisible control characters without touching printable numbers/symbols/accents
        text = CONTROL_CHARS.matcher(text).replaceAll("");
        // Rejoin words broken across lines with a hyphen (e.g., "mainte-\nnance" -> "maintenance")
        // Note: does NOT touch technical specs like "5W-30" because lookbehind/lookahead requires letters + newline
        text = HYPHENATED_LINE_BREAK.matcher(text).replaceAll("");
        // Collapse excessive horizontal whitespace while keeping newlines for table/section readability
        text = MULTIPLE_SPACES.matcher(text).replaceAll(" ");
        // Normalize trailing spaces on each line
        text = text.replaceAll(" *\\n *", "\n");
        // Keep at most one blank line between paragraphs
        text = EXCESSIVE_NEWLINES.matcher(text).replaceAll("\n\n");

        return text.trim();
    }

    /**
     * Attempts to infer a human-readable section heading from the top lines of a cleaned page.
     */
    public String detectSectionHeading(String cleanedPageText) {
        if (cleanedPageText == null || cleanedPageText.isBlank()) {
            return "General";
        }
        String[] lines = cleanedPageText.split("\n");
        for (int i = 0; i < Math.min(lines.length, 5); i++) {
            String candidate = lines[i].trim();
            if (candidate.length() >= 4 && candidate.length() <= 80 && !candidate.matches("^\\d+$")) {
                return candidate;
            }
        }
        return "General";
    }
}
