# Catalogue evidence

[PMBI FAQ](https://www.janaushadhi.gov.in/faq) describes product and MRP listings. [CDSCO approved new drugs](https://cdsco.gov.in/opencms/opencms/en/Approval_new/Approved-New-Drugs/) publishes dated approval documents. Neither review established a reusable, complete product master, redistribution rights, image licence or supported public API. No real records were copied. Obtain written permission covering use, attribution, updates and redistribution before designing any live importer.

public/training.csv contains invented test identifiers. Import only synthetic CSV in the dedicated training project. Save Excel sheets as UTF-8 CSV and preserve codes as text. Native workbook parsing is outstanding. Require code, generic, strength, form and route. Optional brand, manufacturer, ingredients (pipe separated), pack_size, barcode, image_reference and mrp. Preview at most 500 rows under 200 KB. Supply source and version. Active code uniqueness is case-insensitive per branch and barcodes are unique per branch. A single invalid record aborts the transaction. Withdraw a batch to block further selection while preserving history. Existing plans require separate clinical review and explicit revocation.

Search covers names, codes and barcodes. Counter displays the first 500 records. No automatic dosage or substitution and no fuzzy scoring yet.
