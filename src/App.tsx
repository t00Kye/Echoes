import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { TabLayout } from './layouts/TabLayout'
import { CalendarPage } from './pages/CalendarPage'
import { Diary } from './pages/Diary'
import { EchoChat } from './pages/EchoChat'
import { Home } from './pages/Home'
import { MoodEntry } from './pages/MoodEntry'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<TabLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/diary" element={<Diary />} />
        </Route>
        <Route path="/entry" element={<MoodEntry />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/chat" element={<EchoChat />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
