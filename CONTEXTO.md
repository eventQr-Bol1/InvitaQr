# InvitaQr — Contexto rápido
- Repo: eventQr-Bol1/InvitaQr
- Visor interno Excel: src/components/ExcelDirectView.jsx
- Helpers: src/utils/excelRows.js, src/utils/readXlsxFile.js
- Integración: src/components/GuestsView.jsx (handleExportExcel -> setOpenDirectExcel(true))
- Pendiente: revisar por qué falla/no abre Excel tras registrar un invitado; multiusuario en tiempo real (Firestore/Supabase).
