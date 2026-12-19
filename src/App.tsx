import { Route, Routes } from 'react-router-dom'
import './App.css'
import { Title } from './components/scenes/title/title'
import { Menu } from './components/scenes/menu/menu'
import { Setting } from './components/scenes/setting/setting'
import { Game } from './components/scenes/game/game'
import { Practice } from './components/scenes/practice/practice'
import { GameMenu } from './components/scenes/gameMenu/gameMenu'
import { Result } from './components/scenes/result/result'

function App() {
  return (
    <div className='body'>
      <div className='field'>
        <Routes>
          <Route path='/' element={<Title />} />
          <Route path='/menu' element={<Menu />} />
          <Route path='/setting' element={<Setting />} />
          <Route path='/game' element={<Game />} />
          <Route path='/gameMenu' element={<GameMenu />} />
          <Route path='/practice' element={<Practice />} />
          <Route path='/result' element={<Result />} />
        </Routes>
      </div>
    </div>
  )
}

export default App;
