# Workstation Agent

Desktop host pre **remote ovládanie Dev Workstation** cez Tailscale. Beží lokálne ako Tauri appka, vystavuje zabezpečené HTTP API a poskytuje UI pre správu projektov, súborov a shell príkazov.

## Čo to robí

| Komponent | Popis |
|-----------|--------|
| **Tauri app** | Hlavné UI — agent dashboard, projektový archív, súbory, shell |
| **HTTP API** | Port `17890`, Bearer token, len Tailscale + localhost |
| **PWA** | [workstation-control-web](https://github.com/magicasro/workstation-control-web) na Vercel — remote ovládanie z telefónu |

```
Telefón / iný PC          Tailscale HTTPS              Tento PC
┌─────────────────┐      ┌──────────────────┐      ┌─────────────────────┐
│  PWA (Vercel)   │ ───► │ desktop-*.ts.net │ ───► │ Workstation Agent   │
│  token login    │      │ /api/*           │      │ Tauri + Axum :17890 │
└─────────────────┘      └──────────────────┘      └─────────────────────┘
```

## Rýchly štart

### Požiadavky

- Windows 11, Node 20+, pnpm, Rust, Tailscale
- `C:\Program Files\Tailscale\tailscale.exe`

### Spustenie (vývoj)

```powershell
cd C:\Dev\workstation-agent
pnpm install
pnpm run tauri:dev
```

> **Dôležité:** Použi `tauri:dev`, nie `pnpm run dev`. Agent API beží len keď je otvorená Tauri appka.

### Zástupca na ploche

```powershell
pnpm run shortcut
# alebo kompletný finalize (testy + build + zástupca):
pnpm run finalize
```

## Funkcie

- **Agent dashboard** — stav, token, Tailscale, PWA URL, roots
- **Projektový archív** — sken `C:\Dev` + `Dev Workstation`, kolekcie, filtre, hľadanie
- **Súbory** — prehliadanie chránených roots cez API
- **Shell** — allowlist (git, pnpm, npm, docker, tailscale, dir, wsl…)
- **Remote PWA** — rovnaké API cez Tailscale HTTPS

## API endpointy

| Endpoint | Auth | Popis |
|----------|------|--------|
| `GET /health` | nie | Health check |
| `GET /api/status` | áno | Hostname, port, Tailscale, roots |
| `GET /api/files?path=` | áno | Zoznam súborov v roots |
| `GET /api/projects` | áno | Zoznam dev projektov |
| `POST /api/shell` | áno | `{ "command": "git --version" }` |

Token: `Authorization: Bearer <uuid>` — nájdeš v Overview alebo `%APPDATA%\com.magic.workstation-agent\agent-config.json`.

## Testy

```powershell
pnpm run test:run          # unit testy
pnpm run test:integrity    # fmt, clippy, build, scan
pnpm run test:e2e          # live API + Tailscale + PWA (agent musí bežať)
pnpm run check:all         # plná quality gate
```

## Tailscale setup (raz)

```powershell
pwsh -File C:\Dev\_agent\setup-tailscale-serve.ps1
pwsh -File C:\Dev\_agent\setup-firewall-tailscale-only.ps1
pwsh -File C:\Dev\_agent\set-pwa-url.ps1 -Url https://workstation-control-web.vercel.app
```

Stav agenta:

```powershell
pwsh -File C:\Dev\_agent\agent-status.ps1
```

## Konfigurácia

| Súbor | Účel |
|-------|------|
| `%APPDATA%\com.magic.workstation-agent\agent-config.json` | Token, port, roots, PWA URL |
| `C:\Dev\_agent\*.ps1` | Ops skripty |

Default roots: `C:\Dev`, `%USERPROFILE%\Desktop\Dev Workstation`

## Dokumentácia

- [DEVELOPER.md](./DEVELOPER.md) — architektúra, vývoj, deploy
- [ROADMAP-AZ.md](./ROADMAP-AZ.md) — plán fáz A→Z

## Licencia

MIT — pozri [LICENSE.md](./LICENSE.md)