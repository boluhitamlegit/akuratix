import { useEffect, useState, useCallback, useRef } from 'react';
import { ref, onValue, query, limitToLast, get } from 'firebase/database';
import { db, sendScaleCommand, DEFAULT_DEVICE_ID, registerDeviceEntry } from '../lib/firebase';

const ONLINE_TIMEOUT_SEC = 15;

export function useDevicesList() {
  const [devices, setDevices] = useState([
    { id: DEFAULT_DEVICE_ID, name: 'AkuraTix-01' },
  ]);

  useEffect(() => {
    const listRef = ref(db, 'devices/_shared/devices');
    const unsub = onValue(listRef, (snap) => {
      const val = snap.val();
      const map = new Map();
      map.set(DEFAULT_DEVICE_ID, { id: DEFAULT_DEVICE_ID, name: 'AkuraTix-01' });
      if (val && typeof val === 'object') {
        Object.entries(val).forEach(([id, item]) => {
          if (!id.startsWith('_')) {
            map.set(id, {
              id,
              name: item?.name || id,
            });
          }
        });
      }
      setDevices(Array.from(map.values()));
    });

    ['scale_01', 'scale_02', 'scale_03'].forEach((probeId) => {
      get(ref(db, `devices/${probeId}/meta/deviceName`))
        .then((snap) => {
          if (snap.exists()) {
            registerDeviceEntry(probeId, snap.val());
          }
        })
        .catch(() => {});
    });

    return () => unsub();
  }, []);

  return devices;
}

export function useScaleDevice(deviceId) {
  const [meta, setMeta] = useState({
    username: 'operator',
    deviceName: deviceId === 'scale_01' ? 'AkuraTix-01' : deviceId,
    online: false,
    rssi: 0,
    ip: '-',
    lastSeen: 0,
  });

  const [telemetry, setTelemetry] = useState({
    weight: 0,
    target: 500,
    running: false,
    hxReady: false,
    tareDone: false,
    calFactor: 77.92,
    deadzone: 2.5,
    cutoffOffset: 0,
    panMode: false,
    panAutoRelay: false,
    panWeight: 160,
    panTolerance: 35,
    panState: 'IDLE',
    batchCount: 0,
    presetName: '',
    updatedAt: 0,
  });

  const [command, setCommand] = useState({
    id: 0,
    action: 'NONE',
    value: 0,
    ackId: 0,
    status: 'IDLE',
  });

  const [presets, setPresets] = useState([]);
  const [history, setHistory] = useState([]);
  const [weightStream, setWeightStream] = useState([]);
  const [fbConnected, setFbConnected] = useState(false);
  const [isDeviceOnline, setIsDeviceOnline] = useState(false);
  const [loading, setLoading] = useState(true);

  const lastActivityMsRef = useRef(0);
  const lastSeenEpochRef = useRef(0);
  const lastCmdIdRef = useRef(0);

  useEffect(() => {
    const connRef = ref(db, '.info/connected');
    return onValue(connRef, (snap) => {
      setFbConnected(Boolean(snap.val()));
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    setWeightStream([]);
    lastActivityMsRef.current = 0;
    lastSeenEpochRef.current = 0;

    const unsubTelemetry = onValue(ref(db, `devices/${deviceId}/telemetry`), (snap) => {
      setLoading(false);
      const t = snap.val();
      if (!t) return;

      lastActivityMsRef.current = Date.now();
      setTelemetry((prev) => ({ ...prev, ...t }));

      const w = Number(t.weight) || 0;
      setWeightStream((prev) => {
        const next = [...prev, { t: Date.now(), w }];
        return next.length > 32 ? next.slice(next.length - 32) : next;
      });
    });

    const unsubMeta = onValue(ref(db, `devices/${deviceId}/meta`), (snap) => {
      const m = snap.val();
      if (!m) return;
      setMeta((prev) => ({ ...prev, ...m }));
      if (m.deviceName) {
        registerDeviceEntry(deviceId, m.deviceName).catch(() => {});
      }
      const epoch = Number(m.lastSeen) || 0;
      if (epoch > 0 && epoch !== lastSeenEpochRef.current) {
        lastSeenEpochRef.current = epoch;
        lastActivityMsRef.current = Date.now();
      }
    });

    const unsubCmd = onValue(ref(db, `devices/${deviceId}/command`), (snap) => {
      const c = snap.val();
      if (!c) return;
      lastCmdIdRef.current = Number(c.id) || 0;
      setCommand((prev) => ({ ...prev, ...c }));
    });

    const unsubPresets = onValue(ref(db, 'devices/_shared/presets'), (snap) => {
      const p = snap.val();
      if (p) {
        setPresets(Object.entries(p).map(([key, val]) => ({ id: key, ...val })));
        return;
      }
      get(ref(db, `devices/${deviceId}/presets`))
        .then((legacySnap) => {
          const lp = legacySnap.val();
          if (lp) {
            setPresets(Object.entries(lp).map(([key, val]) => ({ id: key, ...val })));
          } else {
            setPresets([]);
          }
        })
        .catch(() => setPresets([]));
    });

    const historyQuery = query(ref(db, `devices/${deviceId}/history`), limitToLast(100));
    const unsubHistory = onValue(historyQuery, (snap) => {
      const h = snap.val();
      if (!h) {
        setHistory([]);
        return;
      }
      const list = Object.entries(h)
        .map(([key, val]) => ({ id: key, deviceId, ...val }))
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      setHistory(list);
    });

    return () => {
      unsubTelemetry();
      unsubMeta();
      unsubCmd();
      unsubPresets();
      unsubHistory();
    };
  }, [deviceId]);

  useEffect(() => {
    const evaluate = () => {
      const nowEpoch = Math.floor(Date.now() / 1000);
      const lastEpoch = Number(meta.lastSeen) || 0;

      if (lastEpoch > 1700000000) {
        setIsDeviceOnline(Math.abs(nowEpoch - lastEpoch) <= ONLINE_TIMEOUT_SEC);
      } else {
        const alive =
          Boolean(meta.online) &&
          lastActivityMsRef.current > 0 &&
          Date.now() - lastActivityMsRef.current <= ONLINE_TIMEOUT_SEC * 1000;
        setIsDeviceOnline(alive);
      }
    };

    evaluate();
    const timer = setInterval(evaluate, 3000);
    return () => clearInterval(timer);
  }, [meta.lastSeen, meta.online]);

  const dispatchCommand = useCallback(
    async (action, value = 0, text = '') => {
      return sendScaleCommand(deviceId, action, {
        value,
        text,
        currentCmdId: lastCmdIdRef.current,
      });
    },
    [deviceId]
  );

  const isCommandPending =
    command.id > 0 && command.ackId !== command.id && command.status === 'PENDING';

  return {
    meta,
    telemetry,
    command,
    presets,
    history,
    weightStream,
    fbConnected,
    isDeviceOnline,
    isCommandPending,
    loading,
    dispatchCommand,
  };
}