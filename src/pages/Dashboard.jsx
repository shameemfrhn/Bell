// src/pages/Dashboard.jsx
import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../firebase';
import {
    collection,
    addDoc,
    serverTimestamp,
    query,
    where,
    onSnapshot,
    orderBy,
    limit
} from 'firebase/firestore';
import { QRCodeSVG } from 'qrcode.react';

export default function Dashboard() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [newBellName, setNewBellName] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [bells, setBells] = useState([]);
    const [visitorLogs, setVisitorLogs] = useState([]);
    const [userInteracted, setUserInteracted] = useState(false);
    const userInteractedRef = useRef(false);
    const navigate = useNavigate();
    const audioRef = useRef(null);
    const visitorLogsRef = useRef([]);

    // Handle user interaction + audio priming + notification permission
    useEffect(() => {
        const handleInteraction = () => {
            // Unlock audio
            if (audioRef.current) {
                audioRef.current.play().catch(() => {});
            }
            
            // Mark as interacted
            setUserInteracted(true);
            userInteractedRef.current = true;
            
            // Request notification permission (user-triggered)
            if ('Notification' in window && Notification.permission === 'default') {
                Notification.requestPermission();
            }
            
            // Clean up
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('touchstart', handleInteraction);
        };

        window.addEventListener('click', handleInteraction);
        window.addEventListener('touchstart', handleInteraction);

        return () => {
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('touchstart', handleInteraction);
        };
    }, []);

    // Auth state listener
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                navigate('/login');
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [navigate]);

    // Load user's bells
    useEffect(() => {
        if (!user) return;

        const q = query(collection(db, 'bells'), where('ownerId', '==', user.uid));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const bellList = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })).sort((a, b) => b.createdAt - a.createdAt);
            setBells(bellList);
        });

        return () => unsubscribe();
    }, [user]);

    // Load real-time visitor logs
    useEffect(() => {
        if (!user || bells.length === 0) {
            setVisitorLogs([]);
            return;
        }

        const bellIds = bells.map(bell => bell.bellId);
        const q = query(
            collection(db, 'rings'),
            where('bellId', 'in', bellIds),
            orderBy('timestamp', 'desc'),
            limit(20)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const logs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            const prevLogs = visitorLogsRef.current;
            const trulyNew = logs.filter(newLog =>
                !prevLogs.some(oldLog => oldLog.id === newLog.id)
            );

            setVisitorLogs(logs);
            visitorLogsRef.current = logs;

            if (trulyNew.length > 0) {
                playAlert();
            }
        });

        return () => unsubscribe();
    }, [user, bells]);

    //  playAlert function
    const playAlert = () => {
        console.log("🔔 playAlert called");
        console.log("userInteracted (ref):", userInteractedRef.current);
        console.log("Browser permission:", Notification.permission);

        // Show notification using browser's actual permission
        if (Notification.permission === 'granted') {
            console.log("📢 Showing notification");
            try {
                new Notification('🚪 Doorbell Rung!', {
                    body: 'Someone is at your door!'
                });
            } catch (err) {
                console.error("Notification error:", err);
            }
        }

        // Play audio
        if (userInteractedRef.current) {
            console.log("🔊 Playing audio...");
            const audio = new Audio('/ding.wav');
            audio.volume = 0.8;
            audio.play().catch(err => {
                console.warn("Audio playback failed:", err);
            });
        }
    };

    const handleCreateBell = async (e) => {
        e.preventDefault();
        if (!newBellName.trim() || isCreating) return;

        setIsCreating(true);
        try {
            const bellId = Math.random().toString(36).substring(2, 10);
            await addDoc(collection(db, 'bells'), {
                name: newBellName.trim(),
                bellId,
                ownerId: user.uid,
                createdAt: serverTimestamp()
            });
            setNewBellName('');
        } catch (error) {
            console.error("Error creating bell:", error);
            alert("Failed to create bell.");
        } finally {
            setIsCreating(false);
        }
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
            <div className="max-w-6xl mx-auto">
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div className="flex items-center gap-2">
                        <h1 className="text-2xl font-bold text-gray-800">Owner Dashboard</h1>
                        <button
                            onClick={() => {
                                console.log("Playing test ding...");
                                const audio = new Audio('/ding.wav');
                                audio.volume = 0.7;
                                audio.play().catch(err => {
                                    console.error("Audio play failed:", err);
                                    alert("Browser blocked audio. Please interact with the page first.");
                                });
                            }}
                            className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200"
                        >
                            🔊 Test Ding
                        </button>
                    </div>
                    <button
                        onClick={() => auth.signOut()}
                        className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                    >
                        Sign Out
                    </button>
                </header>

                {/* Create Bell */}
                <div className="bg-white p-6 rounded-xl shadow mb-6">
                    <h2 className="text-xl font-semibold mb-4">Create New Doorbell</h2>
                    <form onSubmit={handleCreateBell} className="flex gap-2">
                        <input
                            type="text"
                            value={newBellName}
                            onChange={(e) => setNewBellName(e.target.value)}
                            placeholder="e.g., Front Door"
                            className="flex-1 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            maxLength={50}
                        />
                        <button
                            type="submit"
                            disabled={isCreating}
                            className={`px-4 py-2 rounded font-medium ${isCreating ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700 text-white'
                                }`}
                        >
                            {isCreating ? 'Creating...' : 'Create'}
                        </button>
                    </form>
                </div>

                {/* Enable sound hint */}
                {!userInteracted && (
                    <div className="text-sm text-yellow-600 bg-yellow-50 p-3 rounded-lg mb-4 flex items-center">
                        <span className="mr-2">🔊</span>
                        Click anywhere to enable sound alerts
                    </div>
                )}

                {/* Visitor Logs */}
                <div className="bg-white p-6 rounded-xl shadow mb-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-semibold">Recent Rings ({visitorLogs.length})</h2>
                        {Notification.permission !== 'granted' && (
                            <button
                                onClick={() => Notification.permission === 'default' && Notification.requestPermission()}
                                className="text-sm text-blue-600 hover:underline"
                            >
                                Enable Notifications
                            </button>
                        )}
                    </div>

                    {visitorLogs.length === 0 ? (
                        <p className="text-gray-600">No one has rung your bell yet.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead>
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Bell</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Device</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {visitorLogs.map(log => (
                                        <tr key={log.id}>
                                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-800">
                                                {log.timestamp?.toDate?.()?.toLocaleTimeString() || '—'}
                                            </td>
                                            <td className="px-4 py-2 text-sm text-gray-800">
                                                {bells.find(b => b.bellId === log.bellId)?.name || log.bellId}
                                            </td>
                                            <td className="px-4 py-2 text-sm text-gray-600 truncate max-w-xs">
                                                {log.userAgent?.split(')')[0]?.split('(')[1] || 'Unknown'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Bell List */}
                <div>
                    <h2 className="text-xl font-semibold mb-4">Your Doorbells ({bells.length})</h2>
                    {bells.length === 0 ? (
                        <p className="text-gray-600">Create a doorbell above to get started.</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {bells.map(bell => (
                                <div key={bell.id} className="bg-white p-5 rounded-xl shadow text-center">
                                    <h3 className="font-bold text-lg text-gray-800">{bell.name}</h3>
                                    <p className="text-xs text-gray-600 mt-1">ID: {bell.bellId}</p>
                                    <div className="mt-3 flex justify-center">
                                        <QRCodeSVG
                                            value={`${window.location.origin}/bell/${bell.bellId}`}
                                            size={140}
                                            level="M"
                                            includeMargin={true}
                                        />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2">Scan to ring</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}