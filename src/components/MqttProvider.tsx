'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import mqtt, { MqttClient } from 'mqtt';

type MqttContextType = {
    client: MqttClient | null;
    status: string;
    logs: Array<{ topic: string, message: string, time: string }>;
    kiosks: Record<string, { status: string, progress: string, isDone: boolean }>;
    publish: (topic: string, message: string) => void;
};

const MqttContext = createContext<MqttContextType | null>(null);

export const useMqtt = () => {
    const ctx = useContext(MqttContext);
    if (!ctx) throw new Error('useMqtt must be used within MqttProvider');
    return ctx;
};

export const MqttProvider = ({ children }: { children: React.ReactNode }) => {
    const [client, setClient] = useState<MqttClient | null>(null);
    const [status, setStatus] = useState<string>('Connecting...');
    const [logs, setLogs] = useState<Array<{ topic: string, message: string, time: string }>>([]);
    const [kiosks, setKiosks] = useState<Record<string, { status: string, progress: string, isDone: boolean }>>({});

    useEffect(() => {
        // Determine WebSocket Url
        const url = process.env.NEXT_PUBLIC_MQTT_SERVER || 'wss://broker.hivemq.com:8884/mqtt';

        // Connect to HiveMQ Cloud
        const mClient = mqtt.connect(url, {
            username: process.env.NEXT_PUBLIC_MQTT_USER,
            password: process.env.NEXT_PUBLIC_MQTT_PASS,
            clientId: `Web_${Math.random().toString(16).substring(2, 8)}`,
            protocol: 'wss'
        });

        mClient.on('connect', () => {
            setStatus('Connected');
            mClient.subscribe('kios/progress/#');
            mClient.subscribe('kios/complete/#');
            mClient.subscribe('kios/perintah/#');
            mClient.subscribe('kios/status/#'); // Optional heartbeat
        });

        mClient.on('error', (err) => {
            setStatus(`Error: ${err.message}`);
        });

        mClient.on('reconnect', () => {
            setStatus('Reconnecting...');
        });

        mClient.on('close', () => {
            setStatus('Disconnected');
        });

        mClient.on('message', (topic, payload) => {
            const message = payload.toString();
            const time = new Date().toLocaleTimeString();

            // Ensure we only keep last 50 logs
            setLogs((prev) => {
                const newLogs = [{ topic, message, time }, ...prev];
                return newLogs.slice(0, 50);
            });

            // Update Kiosk State
            const segments = topic.split('/');
            if (segments.length >= 3) {
                const action = segments[1]; // progress, complete
                const idMesin = segments[2];

                setKiosks((prev) => {
                    const current = prev[idMesin] || { status: 'Unknown', progress: '', isDone: false };
                    if (action === 'progress') {
                        return { ...prev, [idMesin]: { ...current, status: 'Running', progress: message, isDone: false } };
                    }
                    if (action === 'complete') {
                        return { ...prev, [idMesin]: { ...current, status: 'Standby', progress: '100%', isDone: true } };
                    }
                    // Default
                    return { ...prev, [idMesin]: current };
                });
            }
        });

        setClient(mClient);

        return () => {
            mClient.end();
        };
    }, []);

    const publish = (topic: string, message: string) => {
        if (client && client.connected) {
            client.publish(topic, message);
        } else {
            console.warn('Cannot publish, MQTT client disconnected');
        }
    };

    return (
        <MqttContext.Provider value={{ client, status, logs, kiosks, publish }}>
            {children}
        </MqttContext.Provider>
    );
};
