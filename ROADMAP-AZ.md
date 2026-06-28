# Workstation Agent — plán A → Z

## A. Základ (HOTOVE)
- [x] Chránený template `tauri-starter` + kópia `workstation-agent`
- [x] Agent HTTP server na porte `17890`
- [x] Auth token (Bearer)
- [x] Files API v rámci `C:\Dev` + `Dev Workstation`
- [x] Shell allowlist (PowerShell)
- [x] Dashboard v aplikácii

## B. Tailscale hardening
- [x] Tailscale Serve pre HTTPS endpoint (`setup-tailscale-serve.ps1`) — **aktívne**
- [ ] ACL: len tvoje zariadenia (Tailscale admin console)
- [x] Bind servera len na `127.0.0.1` + `100.x` IP (nie `0.0.0.0`)
- [x] Firewall: port 17890 len z `100.64.0.0/10` (`setup-firewall-tailscale-only.ps1`)

## C. Vercel PWA (remote UI)
- [x] Nový projekt `workstation-control-web` v `C:\Dev`
- [x] Deploy na Vercel — https://workstation-control-web.vercel.app
- [x] Pripojenie na agent API cez Tailscale
- [x] Login + uložený token

## D. Shell ostrý režim
- [ ] WebSocket PTY (live terminál)
- [ ] Session logy do `C:\Dev_logs`
- [ ] Rozšírený allowlist / role

## E. Projektové akcie
- [ ] Tauri projekty: `pnpm tauri:dev`, build, status
- [ ] Docker on-demand: `start-pwa-stack.ps1`
- [ ] AI command bridge (prirodzený jazyk → allowlisted príkaz)

## F. Multi-device
- [ ] iPhone + Mac v tailnete
- [ ] Notifikácie z PC na mobil
- [ ] Voliteľný VPS relay (`tapfast`)

## Rýchly test API (z PC s tokenom)
```powershell
$token = "<token z appky Overview>"
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod "http://127.0.0.1:17890/health"
Invoke-RestMethod "http://127.0.0.1:17890/api/status" -Headers $headers
```