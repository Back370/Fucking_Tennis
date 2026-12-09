import { Route, Routes } from 'react-router-dom'
import './App.css'
import { Title } from './components/scenes/title/title'
import { Menue } from './components/scenes/menue/menue'
import { Setting } from './components/scenes/setting/setting'
import { useState } from 'react'
import { Game } from './components/scenes/game/game'
import { Practice } from './components/scenes/practice/practice'
import { GameMenue } from './components/scenes/gameMenue/gameMenue'

function App() {
  const [page, setPage] = useState<string>("")

  return (
    <div className='field'>
      <Routes>
        <Route path='/' element={<Title />} />
        <Route path='/menue' element={<Menue />} />
        <Route path='/setting' element={<Setting />} />
        <Route path='/game' element={<Game />} />
        <Route path='/gameMenue' element={<GameMenue />} />
        <Route path='/practice' element={<Practice />} />
      </Routes>
    </div>
  )
}

export default App
