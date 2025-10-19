
import React, { useState } from 'react';
import WelcomePage from './components/WelcomePage';
import MainPage from './components/MainPage';

const App: React.FC = () => {
  const [isAppStarted, setIsAppStarted] = useState(false);

  if (!isAppStarted) {
    return <WelcomePage onStart={() => setIsAppStarted(true)} />;
  }

  return <MainPage />;
};

export default App;
