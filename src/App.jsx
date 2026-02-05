// src/App.jsx
import { Routes, Route } from 'react-router-dom';
import VisitorPage from './pages/VisitorPage';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard'; // ✅ Now safe to import

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        <Route path="/bell/:id" element={<VisitorPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/" element={
          <div className="flex items-center justify-center min-h-screen">
            <h1 className="text-2xl text-gray-700">Virtual QR Doorbell</h1>
          </div>
        } />
      </Routes>
    </div>
  );
}

export default App;