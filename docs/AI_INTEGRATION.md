# Extraction and speech

/api/extract is the original fictional Gemini adapter. Obtain GEMINI_API_KEY from [Google AI Studio](https://aistudio.google.com/apikey). Select an available vision model with JSON schema support for GEMINI_MODEL. PNG/JPEG signatures, size and demo assertion are checked. The known sample hash may trigger an explicitly labelled fixture. Unsupported fields and uncertain source text need manual review. Caller declarations do not redact images. Leave keys absent on public origins. Never upload identifiable images.

/api/voice uses fixed Tamil rehearsal scripts. Obtain ELEVENLABS_API_KEY and a licensed ELEVENLABS_VOICE_ID from [ElevenLabs](https://elevenlabs.io/app). Listen to every output before approval. Browser voices vary by device. Provider execution remains unverified.

Training uses manual entry and separate pre-recorded MP3 review per item and language. There is no clinical OCR path. A provider-independent adapter, PDF sandboxing, image quality assessment, reliable redaction, documented processing approval and clinical language review are outstanding.

In addition to the built-in fixture, a trusted operator may allowlist exact fictional images using DEMO_IMAGE_HASHES (comma-separated lowercase SHA-256). Inspect images and metadata first. Obtain the digest with `(Get-FileHash -Algorithm SHA256 -LiteralPath .\fictional.png).Hash.ToLowerInvariant()`. Never approve an identifiable file. Unlisted bytes do not reach Gemini.

For optional Sarvam rehearsal set DEMO_VOICE_PROVIDER=sarvam and obtain SARVAM_API_KEY from [Sarvam](https://dashboard.sarvam.ai/). Uses the [REST speech API](https://docs.sarvam.ai/api-reference/text-to-speech/convert) for fixed Tamil scripts only. Otherwise ElevenLabs is used. Clear fictional browser caches when changing provider. Provider output must be reviewed before approval. No provider request was verified.
