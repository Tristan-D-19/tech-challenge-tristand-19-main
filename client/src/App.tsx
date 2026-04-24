import React from 'react'

import { KnowledgeCheckBlock } from './KnowledgeCheckBlock'
import logoRise360 from './logo-rise-360.svg'
import logoRiseCom from './logo-rise-com.svg'
import './App.css'

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <img src={logoRiseCom} className="App-logo" alt="logo" />
        <h1>Rise Tech Challenge</h1>
        <img src={logoRise360} className="App-logo" alt="logo" />
      </header>
      <main className="App-main">
        <KnowledgeCheckBlock />
      </main>
    </div>
  )
}

export default App
