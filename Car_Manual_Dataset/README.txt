==============================================================================
CAR USER MANUAL DATASET — OFFICIAL OEM KNOWLEDGE BASE FOR RAG
==============================================================================

Overview
--------
Total verified complete user manuals : 21
Manufacturers covered                : 9 (Citroën, Dacia, Ford, Honda, Hyundai, Kia, Mazda, Nissan, Peugeot)
Total pages across corpus            : 10,483
Total PDF size                       : 205.07 MB
Languages                            : English (15), French (6)

Quality Verification Performed on Every PDF
-------------------------------------------
1. Downloaded directly from official car manufacturer servers (HTTP 200).
2. Verified valid PDF binary signature (%PDF-) and complete EOF structure.
3. Parsed with PyMuPDF (MuPDF) with zero page-tree or corruption errors.
4. Verified complete owner's manual length (>= 260 pages; brochures and
   short warranty/reference guides were excluded).
5. Confirmed extractable searchable text across sampled pages (750 to 2,000+
   characters/page; zero scanned image-only PDFs).
6. Verified exact manufacturer, model, edition year, and language from
   front/back cover and edition references.
7. Deduplicated via SHA-256 cryptographic hashes (0 duplicates).

Folder Structure
----------------
Car_Manual_Dataset/
├── metadata.csv           # Structured metadata for RAG filtering & attribution
├── README.txt             # This documentation file
├── Citroen/
│   ├── Citroen_C3_2017.pdf  (312 pages, French, 10.85 MB)
├── Dacia/
│   ├── Dacia_Duster_2023.pdf  (346 pages, French, 10.39 MB)
│   ├── Dacia_Sandero_2022.pdf  (398 pages, French, 9.46 MB)
│   ├── Dacia_Spring_2024.pdf  (284 pages, French, 6.98 MB)
├── Ford/
│   ├── Ford_Escape_2022.pdf  (585 pages, English, 6.15 MB)
├── Honda/
│   ├── Honda_Accord_2022.pdf  (657 pages, English, 11.72 MB)
│   ├── Honda_Civic_2022.pdf  (775 pages, English, 16.84 MB)
├── Hyundai/
│   ├── Hyundai_Elantra_2023.pdf  (572 pages, English, 7.28 MB)
│   ├── Hyundai_Kona_2023.pdf  (602 pages, English, 7.84 MB)
│   ├── Hyundai_Tucson_2022.pdf  (643 pages, English, 11.34 MB)
├── Kia/
│   ├── Kia_Forte_2023.pdf  (528 pages, English, 8.02 MB)
│   ├── Kia_Sorento_2023.pdf  (594 pages, English, 8.18 MB)
│   ├── Kia_Sportage_2023.pdf  (532 pages, English, 8.36 MB)
├── Mazda/
│   ├── Mazda_MX-5_2022.pdf  (503 pages, English, 42.06 MB)
├── Nissan/
│   ├── Nissan_Altima_2023.pdf  (628 pages, English, 3.85 MB)
│   ├── Nissan_Rogue_2022.pdf  (588 pages, English, 2.86 MB)
│   ├── Nissan_Rogue_2023.pdf  (612 pages, English, 2.83 MB)
│   ├── Nissan_Versa_2024.pdf  (508 pages, English, 6.38 MB)
├── Peugeot/
│   ├── Peugeot_208_2020.pdf  (276 pages, French, 8.05 MB)
│   ├── Peugeot_2008_2019.pdf  (260 pages, French, 7.56 MB)
│   ├── Peugeot_308_2023.pdf  (280 pages, English, 8.07 MB)

RAG Integration Guidelines
--------------------------
- Preserve original PDFs without altering technical content.
- Index documents page-by-page storing metadata fields from metadata.csv:
  (document_id, brand, model, year, language, document_title, pdf_filename, page_number).
- Enforce composite vector metadata filters on (brand AND model AND year)
  during retrieval to prevent cross-vehicle hallucinations.

Manufacturers Excluded Due to Official Portal Restrictions (Transparency)
-------------------------------------------------------------------------
- BMW (bmwusa.com / baonline.bmw.com), Volkswagen (userguide.volkswagen.de),
  and Audi (ownersmanual.audi.com): require an active 17-digit vehicle VIN
  or interactive web viewer rather than public standalone PDF downloads.
- Toyota USA CDN (assets.sia.toyota.com): returns HTTP 403 to automated
  downloads (available interactively at https://www.toyota.com/owners/resources/owners-manuals).

Copyright Notice
----------------
All user manuals remain the sole intellectual property of their respective
manufacturers and are assembled strictly for academic/non-commercial RAG research.
