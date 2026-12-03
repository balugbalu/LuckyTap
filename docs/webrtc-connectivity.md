# WebRTC connectivity and TURN configuration

LuckyTap uses PeerJS signaling plus a direct WebRTC DataChannel. GitHub Pages only serves the app; it does not relay game traffic. When offer/answer and ICE candidates are exchanged but the DataChannel never opens, the peers may be behind NATs or firewalls that prevent a direct ICE path.

## Configure TURN

Set `VITE_TURN_SERVERS` in the build environment to a JSON array of authenticated TURN servers. Example format (replace the sample values with your provider's values):

```dotenv
VITE_TURN_SERVERS='[{"urls":["turn:turn.example.com:3478?transport=udp","turns:turn.example.com:5349"],"username":"SHORT_LIVED_USERNAME","credential":"SHORT_LIVED_CREDENTIAL"}]'
VITE_ICE_TRANSPORT_POLICY=all
```

The app merges these relay servers with the existing STUN list for every PeerJS-created `RTCPeerConnection`. `all` permits direct and relayed ICE candidates. For a diagnostic run, set `VITE_ICE_TRANSPORT_POLICY=relay`; this forces traffic through TURN. If relay-only succeeds where `all` fails, the network's direct ICE path is likely blocked. Revert to `all` after testing so clients can use direct connections when available.

After changing build variables, rebuild and redeploy the Pages site, then create a **new room** and have both peers load the new deployment. In Chrome, inspect `chrome://webrtc-internals`; a successful relay attempt should show a selected candidate pair whose candidate type is `relay`, followed by ICE state `connected` and DataChannel state `open`.

## Credentials and deployment security

This app is a static GitHub Pages site. Vite embeds every `VITE_*` value into downloadable client-side JavaScript, including GitHub Actions secrets. **Do not use a permanent TURN username/password or treat GitHub Actions secrets as hidden from site visitors.** Use a TURN provider that issues short-lived, scoped credentials, or add a small authenticated token service that mints them. If you have no safe way to issue credentials, leave TURN unset rather than publish a long-lived secret. GitHub Pages cannot host the credential-minting service.

TURN relays carry peer traffic and consume bandwidth, so expect provider limits or charges. Confirm the provider's recommended UDP/TCP/TLS URLs and ports are reachable from the host and players' networks.

## Troubleshooting

- If the PeerJS room connection cannot be signaled at all, inspect the PeerJS signaling connection; TURN only affects the WebRTC media/data path after signaling.
- If signaling and candidate exchange work but ICE stays `checking` and then becomes `failed`, test `relay` policy and check the selected candidate pair and TURN errors in browser diagnostics.
- If ICE reports `connected` but the app still does not join, inspect the DataChannel `open` event and app protocol messages; a TURN server will not fix room validation or application-level issues.
- Both host and joining clients must use the deployment configured with the TURN servers. Hosts must create a fresh room after updating the deployment.
