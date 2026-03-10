'use client';

import React, { useState } from 'react';
import { useMqtt } from './MqttProvider';
import {
    SignalIcon,
    SignalSlashIcon,
    CpuChipIcon,
    BoltIcon,
    PaperAirplaneIcon,
    QueueListIcon
} from '@heroicons/react/24/outline';
import { nanoid } from 'nanoid';

export const Dashboard = () => {
    const { status: mqttStatus, logs, kiosks, publish } = useMqtt();
    const [selectedKiosk, setSelectedKiosk] = useState<string>('');
    const [startPos, setStartPos] = useState<number>(0);
    const [sequence, setSequence] = useState<string>('12345');
    const [isSending, setIsSending] = useState(false);

    const isConnected = mqttStatus === 'Connected';

    const handleSendCommand = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedKiosk || !sequence) return;

        setIsSending(true);
        const txId = nanoid(8).toUpperCase();
        const payload = `${txId}:${startPos}:${sequence}`;

        publish(`kios/perintah/${selectedKiosk}`, payload);

        setTimeout(() => {
            setIsSending(false);
            setStartPos(0);
            setSequence('');
        }, 500);
    };

    return (
        <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">

            {/* Header */}
            <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-surface-800">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                        <BoltIcon className="w-8 h-8 text-brand-400" />
                        InstaVolt Control Center
                    </h1>
                    <p className="text-surface-400 mt-1">Manage EV Kiosk Operations in Real-time</p>
                </div>

                <div className={`flex items-center gap-2 px-4 py-2 rounded-full border ${isConnected ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                    {isConnected ? <SignalIcon className="w-5 h-5 animate-pulse" /> : <SignalSlashIcon className="w-5 h-5" />}
                    <span className="font-medium">{mqttStatus}</span>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Column - Kiosk Status */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="glass-panel-dark rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-6 text-white pb-4 border-b border-surface-800">
                            <CpuChipIcon className="w-6 h-6 text-brand-400" />
                            <h2 className="text-xl font-semibold">Active Kiosks</h2>
                        </div>

                        {Object.keys(kiosks).length === 0 ? (
                            <div className="text-center py-12 text-surface-400">
                                <SpinnerIcon className="w-8 h-8 mx-auto mb-4 animate-spin text-surface-600" />
                                <p>Waiting for kiosks to connect & report status...</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {Object.entries(kiosks).map(([id, kio]) => (
                                    <div
                                        key={id}
                                        onClick={() => setSelectedKiosk(id)}
                                        className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 ${selectedKiosk === id ? 'border-brand-500 bg-brand-500/10' : 'border-surface-800 bg-surface-900/50 hover:border-surface-700'}`}
                                    >
                                        <div className="flex justify-between items-center mb-3">
                                            <span className="font-mono text-sm font-semibold text-white">{id}</span>
                                            <span className={`text-xs px-2 py-1 rounded-full ${kio.isDone ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'} animate-pulse`}>
                                                {kio.status}
                                            </span>
                                        </div>
                                        {kio.progress && (
                                            <div className="text-sm text-surface-300">
                                                <span className="text-surface-500">Last Progress: </span>
                                                {kio.progress}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Activity Log */}
                    <div className="glass-panel-dark rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-6 text-white pb-4 border-b border-surface-800">
                            <QueueListIcon className="w-6 h-6 text-brand-400" />
                            <h2 className="text-xl font-semibold">Real-time Stream</h2>
                        </div>

                        <div className="bg-surface-950 rounded-xl p-4 font-mono text-sm h-[300px] overflow-y-auto space-y-2 border border-surface-900">
                            {logs.length === 0 ? (
                                <div className="text-surface-600 italic">No activity yet...</div>
                            ) : (
                                logs.map((log, i) => (
                                    <div key={i} className="flex gap-3 items-start p-2 hover:bg-surface-900/50 rounded transition-colors group">
                                        <span className="text-surface-600 whitespace-nowrap">{log.time}</span>
                                        <span className="text-brand-400 font-medium whitespace-nowrap shrink-0">[{log.topic}]</span>
                                        <span className="text-surface-300 break-all">{log.message}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column - Command Center */}
                <div className="lg:col-span-1">
                    <div className="glass-panel-dark rounded-2xl p-6 sticky top-8">
                        <h2 className="text-xl font-semibold text-white mb-6">Send Command</h2>

                        <form onSubmit={handleSendCommand} className="space-y-5">

                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-2">Target Kiosk ID</label>
                                <input
                                    type="text"
                                    required
                                    value={selectedKiosk}
                                    onChange={e => setSelectedKiosk(e.target.value)}
                                    placeholder="e.g. KIOS-A1B2C3"
                                    className="w-full bg-surface-950 border border-surface-800 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-2">Start Position</label>
                                <input
                                    type="number"
                                    min="0"
                                    required
                                    value={startPos}
                                    onChange={e => setStartPos(parseInt(e.target.value))}
                                    className="w-full bg-surface-950 border border-surface-800 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all font-mono"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-surface-300 mb-2">Number Sequence</label>
                                <input
                                    type="text"
                                    required
                                    value={sequence}
                                    onChange={e => setSequence(e.target.value)}
                                    placeholder="e.g. 19283746"
                                    className="w-full bg-surface-950 border border-surface-800 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all font-mono tracking-widest"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={!isConnected || isSending || !selectedKiosk || !sequence}
                                className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-medium py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-brand-500/20"
                            >
                                {isSending ? (
                                    <SpinnerIcon className="w-5 h-5 animate-spin" />
                                ) : (
                                    <>
                                        <PaperAirplaneIcon className="w-5 h-5 -mt-1" />
                                        Deploy Sequence
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-6 pt-6 border-t border-surface-800 text-xs text-surface-500">
                            <p>MQTT Topic: <span className="font-mono text-brand-400">kios/perintah/&#123;id&#125;</span></p>
                            <p className="mt-1">Format: <span className="font-mono text-brand-400">txId:startPos:sequence</span></p>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

const SpinnerIcon = ({ className }: { className?: string }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);
