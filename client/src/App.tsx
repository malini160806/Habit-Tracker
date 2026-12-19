import { BrowserRouter } from 'react-router-dom'
import { Bootstrap } from './app/Bootstrap'
import { ThemeEffect } from './app/theme/ThemeEffect'
import { AppRouter } from './app/router/router'
import { ToastHost } from './components/ui/ToastHost'
import { ConfirmHost } from './components/ui/ConfirmHost'
import { CelebrationHost } from './components/widgets/CelebrationHost'

function App() {
  return (
    <BrowserRouter>
      <Bootstrap>
        <ThemeEffect />
        <AppRouter />
        <ToastHost />
        <ConfirmHost />
        <CelebrationHost />
      </Bootstrap>
    </BrowserRouter>
  )
}

export default App
