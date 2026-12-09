# Hybrid Lab

Web app (PWA) for hybrid athletes: Hyrox, running and strength. It analyses the Apple Health export directly on the device, builds a training plan and generates shareable profiles and images.

- The Apple Health export is processed on the device. Data lives in IndexedDB; an optional account (Supabase, per-user RLS) syncs it across devices.
- "Ver un perfil de ejemplo" loads synthetic demo data (`demo/demo.json`) that can be wiped with one tap.
- Contributors (human or AI): read `AGENTS.md` and `CHANGELOG.md` first.
- Install on iPhone: open in Safari → Share → "Add to Home Screen".
