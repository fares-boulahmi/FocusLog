import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import Areas from "./pages/Areas.jsx";
import Login from "./pages/Login.jsx";
import Today from "./pages/Today.jsx";
import Totals from "./pages/Totals.jsx";

function Protected() {
  const { user } = useAuth();
  if (user === undefined)
    return <span className="loading loading-spinner m-8" />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected />}>
        <Route path="/" element={<Today />} />
        <Route path="/areas" element={<Areas />} />
        <Route path="/totals" element={<Totals />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
