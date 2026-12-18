# Contexto InvitaQr (Termux)

- Repo: eventQr-Bol1/InvitaQr (rama main)
- Entorno: Termux en Android sin `node` ni `python3` (usar `awk`, `sed`, `cat <<'EOF'`, `git`, `gh`).
- Workflow: `build-apk.yml` (disparar con `gh workflow run -R eventQr-Bol1/InvitaQr`).

## Piezas trabajadas
- `src/utils/guestListParser.js`: `parseNameAndPasses` para casos como `"Julio Sapag - 2 pases"`.
- `src/utils/readXlsxFile.js`: `parseXlsxFileToTable(file)`.
- `src/components/ImportGuestsModal.jsx`: cámara + Excel + parser de pases.
- `src/utils/venueHub.js` y `src/components/CentralHubView.jsx`: locales, salones, eventos y QR de local.
- `src/utils/hubPersistence.js`: respaldo local y exportar/importar JSON.
- `package.json`: agregado `@supabase/supabase-js`.
