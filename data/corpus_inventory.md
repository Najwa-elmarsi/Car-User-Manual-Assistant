# Inventaire Officiel Vérifié du Corpus Documentaire (`data/manuals/`)

> Tous les fichiers ci-dessous ont été téléchargés directement depuis les **serveurs officiels des constructeurs** (`HTTP 200`), validés par signature binaire (`%PDF-`), hachés en **SHA-256**, et **réellement extraits page par page** par notre test d'intégration Java (`RealPdfExtractionIntegrationTest` via Spring AI `PagePdfDocumentReader` / Apache PDFBox).  
> **Total vérifié : 7 documents officiels | 4 constructeurs | 3 618 pages | 4 345 chunks RAG | 0 PDF scanné.**

| Constructeur | Modèle | Année | Type | Langue | Fichier local (`data/manuals/...`) | Taille | Pages réelles | Chunks RAG | Moy. car./page | Signature | SHA-256 | Source officielle directe |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Ford** | Escape | 2022 | Owner's Manual | EN | `ford/ford_escape_2022_owners_manual_en.pdf` | 6.15 MB | **584** | **702** | 4 442 | `%PDF-1.6` | `B4799B59D62504B15C5AA67BE8DC8836A76B152B893FAF1E5F9645A2CD71D05B` | `https://www.fordservicecontent.com/Ford_Content/Catalog/owner_information/2022-Ford-Escape-Owners-Manual-version-1_om_EN-USA_09.2-2021.pdf` |
| **Ford** | Escape | 2022 | Manuel du propriétaire | FR | `ford/ford_escape_2022_owners_manual_fr.pdf` | 6.62 MB | **666** | **830** | 4 646 | `%PDF-1.6` | `34D788B335BB05DADD0E5960C1508C9D3527DD4673F720459C837572B0033E97` | `https://www.fordservicecontent.com/Ford_Content/Catalog/owner_information/2022-Ford-Escape-Owners-Manual-version-1_om_FR-CAN_09.2_2021.pdf` |
| **Nissan** | Rogue | 2022 | Owner's Manual | EN | `nissan/nissan_rogue_2022_owners_manual_en.pdf` | 2.86 MB | **585** | **727** | 5 606 | `%PDF-1.6` | `D094F96CB18789413AB1121F5CC9494D08F64B1FDCF71C3D7D9EFBAF21261C40` | `https://www.nissanusa.com/content/dam/Nissan/us/manuals-and-guides/rogue/2022/2022-nissan-rogue-owner-manual.pdf` |
| **Nissan** | Rogue | 2023 | Owner's Manual | EN | `nissan/nissan_rogue_2023_owners_manual_en.pdf` | 2.83 MB | **608** | **752** | 5 660 | `%PDF-1.6` | `F6F7157AE211AF5119B4493E0B4CF24B6D18CBB01912EC9A63E6A20F16F9410B` | `https://www.nissanusa.com/content/dam/Nissan/us/manuals-and-guides/rogue/2023/2023-nissan-rogue-owner-manual.pdf` |
| **Nissan** | Altima | 2023 | Owner's Manual | EN | `nissan/nissan_altima_2023_owners_manual_en.pdf` | 3.85 MB | **625** | **739** | 5 319 | `%PDF-1.6` | `001B98779C393832181FAF6C738FCDA8CFBE17B3FE2C56F571922E4A17BF2F3E` | `https://www.nissanusa.com/content/dam/Nissan/us/manuals-and-guides/altima/2023/2023-nissan-altima-owner-manual.pdf` |
| **Mazda** | MX-5 Miata | 2022 | Owner's Manual | EN | `mazda/mazda_mx5_2022_owners_manual_en.pdf` | 42.06 MB | **500** | **531** | 5 903 | `%PDF-1.6` | `F145150C3FC2BD181367564A606273EB116AE8160A9F658E9243AA662EF96428` | `https://www.mazdausa.com/siteassets/global-resources/vehicle-resources/owner-manuals/2022/mx-5/2022-mx-5-owners-manual.pdf` |
| **Hyundai** | 2022 Lineup | 2022 | Owner's Handbook & Warranty | EN | `hyundai/hyundai_2022_owners_handbook_warranty_en.pdf` | 0.93 MB | **50** | **64** | 5 900 | `%PDF-1.4` | `D5A15CE63485ABF32316E7A843C699FDB6495B1C7FF8F6C0C081FDC46130AFAE` | `https://www.hyundaiusa.com/content/dam/hyundai/us/com/pdf/assurance/2022_Owners_Handbook_Warranty.pdf` |

## Sources vérifiées mais exclues (transparence documentaire)
- **Volkswagen** (`https://userguide.volkswagen.de`) et **BMW** (`https://baonline.bmw.com/`) : accès conditionné par la saisie d'un numéro **VIN à 17 caractères**.
- **Toyota CDN** (`assets.sia.toyota.com/.../T-MMS-23Corolla.pdf`) : renvoie `HTTP 403` au téléchargement automatisé (accessible manuellement via `https://www.toyota.com/owners/resources/owners-manuals`).

## Conditions d'utilisation et conformité Git
Les manuels PDF restent la propriété exclusive de leurs constructeurs (copyright *All Rights Reserved*). Conformément aux bonnes pratiques juridiques, `data/manuals/**/*.pdf` et `*.pdf` sont exclus via `.gitignore` afin de ne jamais redistribuer de fichiers protégés sur un dépôt GitHub public.
