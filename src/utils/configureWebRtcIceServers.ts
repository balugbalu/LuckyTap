type IceServerConfig = RTCIceServer & { username?: string; credential?: string };

type IceConfigEnv = ImportMetaEnv & {
  readonly VITE_TURN_SERVERS?: string;
  readonly VITE_ICE_TRANSPORT_POLICY?: string;
};

/**
 * Merge optional TURN configuration into PeerJS's RTCPeerConnection config.
 * TURN credentials are public in a static GitHub Pages build: use short-lived,
 * restricted credentials from a token service, never a permanent TURN password.
 */
export function configureWebRtcIceServers(): void {
  if (typeof window === 'undefined' || !window.RTCPeerConnection) return;

  const env = import.meta.env as IceConfigEnv;
  let turnServers: IceServerConfig[] = [];
  const rawTurnServers = env.VITE_TURN_SERVERS?.trim();

  if (rawTurnServers) {
    try {
      const parsed: unknown = JSON.parse(rawTurnServers);
      if (!Array.isArray(parsed)) {
        throw new Error('VITE_TURN_SERVERS must be a JSON array');
      }

      turnServers = parsed.filter((server): server is IceServerConfig => {
        if (!server || typeof server !== 'object') return false;
        const candidate = server as Partial<IceServerConfig>;
        const urls = Array.isArray(candidate.urls)
          ? candidate.urls
          : [candidate.urls];
        return urls.some(
          (url) => typeof url === 'string' && /^turns?:/i.test(url)
        );
      });

      if (turnServers.length !== parsed.length) {
        console.warn(
          '[LuckyTap] Ignored invalid TURN entries in VITE_TURN_SERVERS.'
        );
      }
    } catch (error) {
      console.error(
        '[LuckyTap] Could not parse VITE_TURN_SERVERS; continuing with STUN only.',
        error
      );
      return;
    }
  }

  const policy = env.VITE_ICE_TRANSPORT_POLICY?.trim().toLowerCase();
  const forceRelay = policy === 'relay';
  if (policy && policy !== 'all' && !forceRelay) {
    console.warn(
      '[LuckyTap] VITE_ICE_TRANSPORT_POLICY must be "all" or "relay"; using browser default.'
    );
  }
  if (forceRelay && turnServers.length === 0) {
    console.warn(
      '[LuckyTap] Relay-only ICE is enabled but no valid TURN server is configured; connections will fail.'
    );
  }
  if (turnServers.length === 0 && !forceRelay) return;

  const NativePeerConnection = window.RTCPeerConnection;
  const wrappedPeerConnection = new Proxy(NativePeerConnection, {
    construct(target, args, newTarget) {
      const [configuration = {}, ...rest] = args as [
        RTCConfiguration?,
        ...unknown[],
      ];
      const existingServers = configuration?.iceServers ?? [];
      const mergedConfiguration: RTCConfiguration = {
        ...configuration,
        iceServers: [...existingServers, ...turnServers],
        ...(forceRelay ? { iceTransportPolicy: 'relay' as RTCIceTransportPolicy } : {}),
      };
      return Reflect.construct(
        target,
        [mergedConfiguration, ...rest],
        newTarget
      );
    },
  });

  try {
    window.RTCPeerConnection = wrappedPeerConnection;
  } catch (error) {
    console.error(
      '[LuckyTap] Could not install TURN configuration in this browser.',
      error
    );
  }
}
