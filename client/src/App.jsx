import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Funds from './pages/Funds.jsx';
import Saved from './pages/Saved.jsx';
import AuthPage from './pages/AuthPage.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Funds />} />
        <Route path="saved" element={<Saved />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
