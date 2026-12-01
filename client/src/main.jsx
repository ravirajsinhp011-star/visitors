import React from 'react'; import { createRoot } from 'react-dom/client'; import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Visit from './pages/Visit.jsx'; import Display from './pages/Display.jsx'; import Admin from './pages/Admin.jsx'; import './styles.css';
const Shell = ({ children }) => <><header className="top"><Link to="/" className="logo">Photo Wall</Link><nav><Link to="/">Add photos</Link><Link to="/display">Open display</Link><Link to="/admin">Admin</Link></nav></header>{children}</>;
createRoot(document.getElementById('root')).render(<BrowserRouter><Routes>
  <Route path="/display" element={<Display />} />
  <Route path="/admin" element={<Shell><Admin /></Shell>} />
  <Route path="*" element={<Shell><Visit /></Shell>} />
</Routes></BrowserRouter>);
