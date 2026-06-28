# Workstation Agent — Developer Guide

## Repozitáre

| Projekt | Cesta | Úloha |
|---------|-------|-------|
| **workstation-agent** | `C:\Dev\workstation-agent` | Tauri host + HTTP API |
| **workstation-control-web** | `C:\Dev\workstation-control-web` | React PWA na Vercel |
| **_agent** | `C:\Dev\_agent` | Ops skripty (nie v git) |

## Architektúra

### Rust (`src-tauri/src/agent/`)

| Modul | Súbor | Zodpovednosť |
|-------|-------|--------------|
| `server` | `server.rs` | Axum router, CORS PNA, auth middleware |
| `config` | `config.rs` | Token, port 17890, roots, Tailscale helpers |
| `files` | `files.rs` | Listovanie v rámci roots |
| `projects` | `projects.rs` | Rekurzívny scan, `folders/` archív pravidlo |
| `shell` | `shell.rs` | PowerShell allowlist + blocklist |

Agent server sa štartuje v `lib.rs` cez `start_agent_server()` pri štarte appky.

### Frontend (`src/`)

| Cesta | Úloha |
|-------|-------|
| `components/agent/AgentDashboard.tsx` | Overview / files / shell |
| `components/projects/ProjectArchive.tsx` | Archív projektov |
| `components/projects/ProjectRail.tsx` | Sidebar: Agent ↔ Folders |
| `store/agent-store.ts` | `mainView`, `dashboardTab`, `openProject()` |
| `lib/tauri-runtime.ts` | Guard proti `invoke` v prehliadači |

### Bindings

TypeScript bindings: `src/lib/tauri-bindings.ts` (generované cez tauri-specta).

```powershell
pnpm run rust:bindings   # export TS typov z Rust
```

## HTTP API — implementácia

Router v `server.rs`:

```rust
.route("/health", get(health))
.route("/api/status", get(status))
.route("/api/files", get(list_files))
.route("/api/projects", get(list_projects))
.route("/api/shell", post(run_shell))
```

Auth: `Authorization: Bearer {token}` — token v `agent-config.json`.

CORS: `CorsLayer::permissive().allow_private_network(true)` — nutné pre Chrome PNA z Vercel PWA.

## Project scan logika

`projects.rs`:

- Max hĺbka 10
- Priečinok `folders` → všetky deti = projekty (Lenovo archív)
- Skip: `_` prefix, `tauri-starter` (ACL)
- Access denied → warn + skip (nefailuje celý scan)

## Vývoj

```powershell
cd C:\Dev\workstation-agent
pnpm install
pnpm run tauri:dev
```

Po zmene Rust kódu reštartuj `tauri:dev` (hot reload neaplikuje Rust vždy).

### Quality gate

```powershell
pnpm run check:all
pnpm run test:integrity
pnpm run test:e2e        # vyžaduje bežiacu appku
```

### Release build

```powershell
pnpm run tauri:build
# výstup: src-tauri/target/release/workstation-agent.exe
# inštalátor: src-tauri/target/release/bundle/msi/
```

## PWA integrácia

1. Deploy PWA: `C:\Dev\workstation-control-web\scripts\deploy-vercel.ps1`
2. Nastav `VITE_AGENT_URL` na Tailscale DNS (`https://desktop-*.tail*.ts.net`)
3. Link do agent config: `set-pwa-url.ps1`
4. PWA fetch používa `targetAddressSpace: 'local'` (Chrome LNA)

Po regenerácii tokenu v desktop appke sa musí používateľ znova prihlásiť v PWA.

## Ops skripty (`C:\Dev\_agent\`)

| Skript | Účel |
|--------|------|
| `agent-status.ps1` | Kompletný stav + copy block |
| `e2e-test.ps1` | Live API + Tailscale + PWA |
| `integrity-test.ps1` | Unit, clippy, build, scan |
| `create-desktop-shortcut.ps1` | Zástupca na ploche |
| `finalize.ps1` | integrity → e2e → build → shortcut |
| `setup-tailscale-serve.ps1` | HTTPS proxy na :17890 |
| `setup-firewall-tailscale-only.ps1` | Firewall 100.64.0.0/10 |

Env pre integrity test:

```powershell
$env:WS_ARCHIVE_PATH = 'D:\moje\folders'   # voliteľné
```

## Bezpečnosť

- Agent binduje `127.0.0.1` + Tailscale IP (nie `0.0.0.0`)
- Firewall: port 17890 len z Tailscale CGNAT
- Shell: allowlist prefixov + blocklist nebezpečných príkazov
- Files: len v rámci `config.roots`
- Token: UUID v config, nie v kóde

## GitHub

```powershell
cd C:\Dev\workstation-agent
git init
git add .
git commit -m "feat: Workstation Agent v0.1.0"
gh repo create magicasro/workstation-agent --public --source=. --push
```

## Známe obmedzenia

- Agent HTTP beží len keď je Tauri app otvorená (nie Windows service)
- `cargo test --lib` na Windows môže padať (`STATUS_ENTRYPOINT_NOT_FOUND`) — integrity test používa filesystem validáciu
- Rust project scan testy sú v `projects.rs` ale spúšťajú sa len ak `cargo test` funguje

## Ďalšie kroky (roadmap)

Pozri [ROADMAP-AZ.md](./ROADMAP-AZ.md): Tailscale ACL, live PTY shell, autostart, custom ikony.