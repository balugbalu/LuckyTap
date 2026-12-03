import { configureWebRtcIceServers } from './utils/configureWebRtcIceServers';

// PeerJS creates RTCPeerConnection instances later, when rooms are created/joined.
// Install the ICE config before rendering the app so every PeerJS connection uses it.
configureWebRtcIceServers();

import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
