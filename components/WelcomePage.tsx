import React from 'react';

interface WelcomePageProps {
  onStart: () => void;
}

const WelcomePage: React.FC<WelcomePageProps> = ({ onStart }) => {
  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center text-center p-4">
      <div className="absolute inset-0 bg-grid-white/[0.05] [mask-image:linear-gradient(to_bottom,white_10%,transparent_100%)]"></div>
      <main className="z-10 flex flex-col items-center">
        <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
          sum1tric roasts
        </h1>
        <p className="mt-2 text-lg text-gray-400">Copyright sum1</p>
        <p className="mt-4 max-w-xl text-lg text-gray-300">
          Think you've got what it takes? Upload your pic, answer my questions, and prove you're not just a pretty face. Or fail, and get roasted. Your call.
        </p>
        <button
          onClick={onStart}
          className="mt-8 px-8 py-3 bg-white text-gray-900 font-bold rounded-full text-lg transform transition-transform duration-300 hover:scale-105 hover:bg-gray-200 focus:outline-none focus:ring-4 focus:ring-purple-500"
        >
          ai iykyk
        </button>
      </main>
    </div>
  );
};

export default WelcomePage;
