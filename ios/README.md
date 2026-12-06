# Đám Cưới Chuột — iOS app

SwiftUI + WKWebView wrapper. The web game is copied into the bundle (`DamCuoiChuot/www`, git-ignored) and served from the
custom scheme `dcc://localhost/` by `BundleSchemeHandler`, so the app runs offline and downloads no code.
Bundle id `com.damcuoichuot.app`, team `UXMSCVRD87` (HPH Remote LLC), App Store Connect app id 6843547801.

## Build

- `./sync-www.sh` before every build: copies the web files into `DamCuoiChuot/www`, then runs `patch-www.py`.
- `patch-www.py` makes the iOS-only copy changes (no "đang khắc ván" / "Sắp có" placeholders, no "bản thử" / "thử nghiệm" labels,
  loading text "Đang tải…"). The web repo is never touched. It fails loudly if a web file changed so an edit no longer matches once.
- Simulator: `xcodebuild -project DamCuoiChuot.xcodeproj -scheme DamCuoiChuot -destination 'platform=iOS Simulator,id=<udid>' -derivedDataPath ./dd build`
- Archive and upload: skill ship-ios-app, `scripts/ship.sh <abs path of ios> DamCuoiChuot.xcodeproj DamCuoiChuot UXMSCVRD87`.
- `store/iphone` (1320x2868) and `store/ipad` (2064x2752) are the App Store screenshots. None shows chat or rankings.

## Store-copy rule (owner)

Do not mention chat or leaderboards/rankings in the App Store description, promo text, screenshots or in-app wrapper copy. Nothing is
hidden in the game itself. Compliance forms (age rating, App Privacy, review notes) stay truthful. Submit for review only after the owner says so.

## TODO for the PC: let the app talk to the online servers (Cloudflare Workers)

The online features (Hội Làng, rankings, Chợ bạn, shared jigsaw, Chương XI online, hired-hands chat) check the `Origin` header.
The app's origin is `dcc://localhost`, which the workers did not allow, so they answered 403 from the app. This commit adds it in four places:

| Folder | File | Change |
|---|---|---|
| `worker/` (dcc-lang) | `src/index.js` line 5 | `'dcc://localhost'` added to `ORIGINS` |
| `worker-cho/` (dcc-cho) | `src/index.js` line 5 | same |
| `worker-nguoilam/` (dcc-nguoilam) | `src/index.js` line 8 | `/^dcc:\/\/localhost$/` added to `ORIGINS` |
| `server/phong-choi/` (dcc-phong-choi) | `src/index.js` line 40 | `dcc:\/\/localhost` branch added to `ORIGIN_OK` |

**Still to do: deploy all four** (the Mac used for the iOS build has no node). On a machine with node, logged in to the Cloudflare account that
owns the workers (`npx wrangler login`), in each of the four folders:

```bash
npm i && npx wrangler deploy
```

- No Durable Object rename needed: the origin check is in the Worker's `fetch`, not in the object.
- Do not touch the `ANTHROPIC_API_KEY` secret of `worker-nguoilam`.
- Check afterwards: this must print `101`, and the same request with `Origin: https://evil.example` must print `403`:

```bash
curl -s -o /dev/null -w "%{http_code}\n" -H "Origin: dcc://localhost" -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" https://dcc-lang.dcc-phong-choi.workers.dev/ws
```

## Other open items

- Icon is the 512 px web icon upscaled to 1024 (soft); a real 1024 master would be better.
- privacy.html does not mention the iOS app yet.
- Guideline 1.2 (UGC): no report/block mechanism yet.
