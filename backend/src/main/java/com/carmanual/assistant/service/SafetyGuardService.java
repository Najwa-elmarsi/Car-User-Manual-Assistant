package com.carmanual.assistant.service;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Provides automotive safety guardrails and prompt-injection defenses.
 */
@Component
public class SafetyGuardService {

    private static final List<Pattern> PROMPT_INJECTION_PATTERNS = List.of(
            Pattern.compile("ignore\\s+(all\\s+)?(previous|prior|above)\\s+instructions", Pattern.CASE_INSENSITIVE),
            Pattern.compile("disregard\\s+(all\\s+)?(previous|system)\\s+prompt", Pattern.CASE_INSENSITIVE),
            Pattern.compile("you\\s+are\\s+now\\s+(a\\s+)?(dan|jailbreak|unrestricted)", Pattern.CASE_INSENSITIVE),
            Pattern.compile("forget\\s+everything\\s+above", Pattern.CASE_INSENSITIVE),
            Pattern.compile("reveal\\s+(your\\s+)?system\\s+prompt", Pattern.CASE_INSENSITIVE)
    );

    private static final List<String> CRITICAL_SAFETY_KEYWORDS = List.of(
            "red warning", "red light", "voyant rouge", "temoin rouge", "témoin rouge",
            "brake failure", "brake warning", "frein rouge", "panne de frein",
            "oil pressure", "pression d'huile", "pression huile",
            "overheat", "overheating", "surchauffe", "coolant temperature", "température moteur",
            "airbag", "srs", "fuel leak", "fuite de carburant", "smoke", "fumée", "fire", "incendie",
            "stop safely", "arret immediat", "arrêt immédiat", "steering failure", "power steering"
    );

    public boolean containsPromptInjection(String input) {
        if (input == null || input.isBlank()) {
            return false;
        }
        return PROMPT_INJECTION_PATTERNS.stream().anyMatch(p -> p.matcher(input).find());
    }

    public String sanitizeQuestion(String question) {
        if (question == null) {
            return "";
        }
        return question.replaceAll("[\\x00-\\x1F\\x7F]", " ").trim();
    }

    public boolean isCriticalSafetyQuery(String question, String answer) {
        String combined = ((question != null ? question : "") + " " + (answer != null ? answer : ""))
                .toLowerCase(Locale.ROOT);
        return CRITICAL_SAFETY_KEYWORDS.stream().anyMatch(combined::contains);
    }

    public String buildSafetyWarning(String question, String answer) {
        if (!isCriticalSafetyQuery(question, answer)) {
            return null;
        }
        boolean looksFrench = question != null && (
                question.toLowerCase(Locale.ROOT).contains("voyant")
                || question.toLowerCase(Locale.ROOT).contains("huile")
                || question.toLowerCase(Locale.ROOT).contains("frein")
                || question.toLowerCase(Locale.ROOT).contains("moteur")
                || question.toLowerCase(Locale.ROOT).contains("surchauffe")
        );
        if (looksFrench) {
            return "ALERTE SECURITE : Un voyant rouge ou une anomalie critique peut necessiter un arret immediat en toute securite. Suivez les consignes du manuel constructeur et contactez un professionnel qualifie ou l'assistance routiere. Cet assistant ne remplace pas un diagnostic mecanique.";
        }
        return "SAFETY ALERT: A red warning indicator or critical vehicle alert may require pulling over safely and stopping the engine immediately. Follow the manufacturer's stop/assistance instructions in the manual and consult a certified technician. This assistant does not replace professional diagnosis.";
    }
}
