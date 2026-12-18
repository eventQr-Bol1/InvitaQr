# Contexto InvitaQr

- **Repo**: `eventQr-Bol1/InvitaQr` (local: `~/invita-qr`)
- **Supabase**: proyecto `txjauhzsvralizenybbg` (`eventQr-Bol1's Project`), URL `https://txjauhzsvralizenybbg.supabase.co`
- **Tablas**: `venues`, `halls`, `events` (índice `events_staff_code_idx` en `staff_code`), `guests`, `checkins`
- **Seguridad**: RLS habilitado y políticas `anon_all_*` aplicadas; usar clave pública (`publishable` o `anon` legacy), **nunca** `sb_secret_*`
- **GitHub Secrets**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- **Workflows**: `build-apk.yml` (admin) y variante cliente con `VITE_APP_MODE=client`
- **Flujo acordado**: variante cliente compilada aparte (APK acotado a evento vinculado por PIN/`staff_code`: añadir invitados, generar QR, escanear check-in; sin crear/editar eventos ni panel admin)
