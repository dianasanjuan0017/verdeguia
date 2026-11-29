import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Demo from './pages/Demo.jsx'
import Ficha from './pages/Ficha.jsx'
import Admin from './pages/Admin.jsx'
import NoEncontrada from './pages/NoEncontrada.jsx'
import { configurado } from './supabaseClient.js'

export default function App() {
  return (
    <>
      {!configurado && (
        <p className="aviso aviso-error aviso-global" role="alert">
          Falta configurar Supabase. Copia .env.example a .env.local y completa las variables.
        </p>
      )}
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="*" element={<NoEncontrada />} />
        </Route>
        <Route path="/f/:codigo" element={<Ficha />} />
        <Route path="/acceso" element={<Admin />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </>
  )
}
