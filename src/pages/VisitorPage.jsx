// src/pages/VisitorPage.jsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function VisitorPage() {
  const { id } = useParams(); // e.g., "abc123"
  const [isLoading, setIsLoading] = useState(false);
  const [hasRung, setHasRung] = useState(false);

  const handleRingBell = async () => {
    if (isLoading) return;
    setIsLoading(true);

    try {
      // Add a new ring event to Firestore
      await addDoc(collection(db, 'rings'), {
        bellId: id,
        timestamp: serverTimestamp(),
        userAgent: navigator.userAgent,
        status: 'pending' // owner hasn't seen it yet
      });
      setHasRung(true);
    } catch (error) {
      console.error("Error ringing bell:", error);
      alert("Failed to ring bell. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.title = "Ring the Doorbell";
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-blue-50">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Virtual Doorbell</h1>
      
      {!hasRung ? (
        <>
          <p className="text-gray-600 mb-8 text-center">
            You're at the door for bell ID: <span className="font-mono bg-gray-200 px-2 py-1 rounded">{id}</span>
          </p>
          <button
            onClick={handleRingBell}
            disabled={isLoading}
            className={`px-8 py-4 text-xl font-semibold rounded-full shadow-lg transition ${
              isLoading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
          >
            {isLoading ? 'Ringing...' : '🔔 Ring Bell'}
          </button>
        </>
      ) : (
        <div className="text-center">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-gray-800">Bell Rung!</h2>
          <p className="text-gray-600 mt-2">The owner has been notified.</p>
        </div>
      )}
    </div>
  );
}