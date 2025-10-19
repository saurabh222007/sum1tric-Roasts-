import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GameState, Question } from '../types';
import { fileToGenerativePart } from '../utils/fileUtils';
import { checkForFaceInImage, generateQuizQuestion, generateRoastCaption } from '../services/geminiService';
import { audioService } from '../services/audioService';

const Loader: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex flex-col items-center justify-center text-center p-4">
    <svg className="animate-spin h-12 w-12 text-purple-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    <p className="mt-4 text-lg text-gray-300">{message}</p>
  </div>
);

const ImageUploader: React.FC<{ onImageUpload: (file: File) => void }> = ({ onImageUpload }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageUpload(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center">
      <h2 className="text-3xl font-bold text-center">First, show me who I'm dealing with.</h2>
      <p className="text-gray-400 mt-2 text-center">Upload a picture with your face. Or don't. See what happens.</p>
      <div 
        className="mt-6 w-full h-64 border-2 border-dashed border-gray-600 rounded-lg flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:border-purple-400 hover:text-purple-400 transition-colors"
        onClick={handleClick}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p className="mt-2">Click to upload image</p>
      </div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
      />
    </div>
  );
};

const QuizView: React.FC<{
  question: Question;
  onAnswer: (answer: string) => void;
  questionNumber: number;
  score: number;
}> = ({ question, onAnswer, questionNumber, score }) => {
  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center animate-fade-in">
      <div className="w-full flex justify-between items-center mb-4">
        <p className="text-lg font-semibold text-gray-300">Question {questionNumber}</p>
        <p className="text-lg font-semibold text-purple-400">Score: {score}</p>
      </div>
      <h2 className="text-2xl md:text-3xl font-bold text-center">{question.question}</h2>
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        {question.options.map((option) => (
          <button
            key={option}
            onClick={() => onAnswer(option)}
            className="p-4 bg-gray-800 rounded-lg text-lg text-left hover:bg-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all duration-200"
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
};

const RoastResult: React.FC<{
    imageUrl: string;
    caption: string;
    onPlayAgain: () => void;
  }> = ({ imageUrl, caption, onPlayAgain }) => {
    return (
      <div className="w-full max-w-md mx-auto flex flex-col items-center animate-fade-in">
        <h2 className="text-4xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-yellow-500">ROASTED.</h2>
        <div className="relative mt-6 w-full shadow-lg rounded-lg overflow-hidden">
          <img src={imageUrl} alt="User for roast" className="w-full h-auto" />
          <p className="absolute bottom-0 left-0 right-0 p-4 bg-black bg-opacity-70 text-white text-xl md:text-2xl font-bold text-center uppercase tracking-wide">
            {caption}
          </p>
        </div>
        <button
          onClick={onPlayAgain}
          className="mt-8 px-8 py-3 bg-white text-gray-900 font-bold rounded-full text-lg transform transition-transform duration-300 hover:scale-105 hover:bg-gray-200 focus:outline-none focus:ring-4 focus:ring-purple-500"
        >
          Dare to Play Again?
        </button>
      </div>
    );
};

const MuteButton: React.FC<{ isMuted: boolean; onToggle: () => void }> = ({ isMuted, onToggle }) => (
    <button
      onClick={onToggle}
      className="absolute top-4 right-4 z-20 p-2 rounded-full bg-gray-800 hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500"
      aria-label={isMuted ? 'Unmute' : 'Mute'}
    >
      {isMuted ? (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 14l-2-2m0 0l-2-2m2 2l2-2m-2 2l2 2" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M17 4v16M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
        </svg>
      )}
    </button>
);

const MainPage: React.FC = () => {
    const [gameState, setGameState] = useState<GameState>('uploading');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [userImage, setUserImage] = useState<{ url: string; part: { mimeType: string, data: string } } | null>(null);
    const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
    const [score, setScore] = useState(0);
    const [questionNumber, setQuestionNumber] = useState(1);
    const [roastCaption, setRoastCaption] = useState<string>('');
    const [isMuted, setIsMuted] = useState(audioService.getIsMuted());

    useEffect(() => {
        if (gameState === 'quiz' && questionNumber === 1) {
            audioService.playSound('start');
        } else if (gameState === 'roast_result') {
            audioService.playSound('end');
        }
    }, [gameState, questionNumber]);
    
    const toggleMute = () => {
        const newMuteState = audioService.toggleMute();
        setIsMuted(newMuteState);
    };

    const resetGame = () => {
        setGameState('uploading');
        setErrorMessage(null);
        setUserImage(null);
        setCurrentQuestion(null);
        setScore(0);
        setQuestionNumber(1);
        setRoastCaption('');
    };
    
    const fetchQuestion = useCallback(async () => {
        if (!userImage) return;

        const question = await generateQuizQuestion(userImage.part.mimeType, userImage.part.data, score);
        if (question) {
            setCurrentQuestion(question);
            setGameState('quiz');
        } else {
            setGameState('error');
            setErrorMessage("Couldn't cook up a question. Try again later.");
        }
    }, [score, userImage]);

    const handleImageUpload = async (file: File) => {
        audioService.init();
        setGameState('validating_face');
        const imagePart = await fileToGenerativePart(file);
        
        const hasFace = await checkForFaceInImage(imagePart.mimeType, imagePart.data);

        if (hasFace) {
            const imageUrl = URL.createObjectURL(file);
            setUserImage({ url: imageUrl, part: imagePart });
            setErrorMessage(null);
        } else {
            setGameState('error');
            setErrorMessage("No face detected! I can't roast an elbow. Try another pic.");
        }
    };

    useEffect(() => {
        if (gameState === 'validating_face' && userImage && !errorMessage) {
            fetchQuestion();
        }
    }, [gameState, userImage, errorMessage, fetchQuestion]);
    
    const handleAnswer = async (answer: string) => {
        if (!currentQuestion) return;
        
        if (answer.toLowerCase().trim() === currentQuestion.answer.toLowerCase().trim()) {
            audioService.playSound('correct');
            setScore(prev => prev + 1);
            setQuestionNumber(prev => prev + 1);
            setCurrentQuestion(null);
            setGameState('validating_face');
        } else {
            audioService.playSound('incorrect');
            setGameState('generating_roast');
            if(userImage){
                const caption = await generateRoastCaption(userImage.part.mimeType, userImage.part.data, score);
                setRoastCaption(caption);
                setGameState('roast_result');
            } else {
                 setGameState('error');
                 setErrorMessage("Image lost! Can't roast a ghost.");
            }
        }
    };
    
    const renderContent = () => {
        if (errorMessage) {
            return (
                <div className="text-center">
                    <p className="text-2xl text-red-500 font-bold">{errorMessage}</p>
                    <button onClick={resetGame} className="mt-4 px-6 py-2 bg-purple-600 rounded-full font-semibold hover:bg-purple-700">Try Again</button>
                </div>
            )
        }

        switch (gameState) {
            case 'uploading':
                return <ImageUploader onImageUpload={handleImageUpload} />;
            case 'validating_face':
                return <Loader message={questionNumber > 1 ? `Correct! Fetching next question...` : "Analyzing your vibe..."} />;
            case 'quiz':
                return currentQuestion ? <QuizView question={currentQuestion} onAnswer={handleAnswer} questionNumber={questionNumber} score={score} /> : <Loader message="Summoning a question..." />;
            case 'generating_roast':
                return <Loader message="Sharpening my wit... preparing the roast." />;
            case 'roast_result':
                return userImage && <RoastResult imageUrl={userImage.url} caption={roastCaption} onPlayAgain={resetGame} />;
            case 'error':
                 return (
                    <div className="text-center">
                        <p className="text-2xl text-red-500 font-bold">{errorMessage || 'Something went wrong.'}</p>
                        <button onClick={resetGame} className="mt-4 px-6 py-2 bg-purple-600 rounded-full font-semibold hover:bg-purple-700">Start Over</button>
                    </div>
                )
            default:
                return <ImageUploader onImageUpload={handleImageUpload} />;
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4 relative">
            <MuteButton isMuted={isMuted} onToggle={toggleMute} />
            <div className="absolute inset-0 bg-grid-white/[0.05] [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]"></div>
            <main className="z-10 w-full flex items-center justify-center" style={{minHeight: '400px'}}>
                {renderContent()}
            </main>
            <footer className="absolute bottom-4 text-gray-500 text-sm z-10">
                Copyright sum1
            </footer>
        </div>
    );
};

export default MainPage;
