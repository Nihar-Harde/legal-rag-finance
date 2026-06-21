import { useState, useRef, useEffect } from 'react';
import Navbar from './Navbar';
import QueryForm from './QueryForm';
import LoadingState from './LoadingState';
import ResponsePanel from './ResponsePanel';
import ErrorCard from './ErrorCard';
import About from './About';
import Sidebar from './Sidebar';
import { useQuery } from './useQuery';

function App() {
  const { messages, loading, error, executeQuery, clearChat } = useQuery();
  const chatEndRef = useRef(null);

  // Lifted state for Sidebar configuration
  const [userType, setUserType] = useState('general');
  const [sourceFilter, setSourceFilter] = useState(null);
  const [topK, setTopK] = useState(5);
  const [responseLanguage, setResponseLanguage] = useState('en');

  const handleQuerySubmit = async (queryText) => {
    await executeQuery({
      query: queryText,
      userType,
      sourceFilter,
      topK,
      responseLanguage,
    });
  };

  useEffect(() => {
    if (messages.length > 0) {
       chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  return (
    <div className="h-screen bg-[var(--ink)] overflow-hidden flex flex-col">
      <Navbar />
      
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <Sidebar 
          clearChat={clearChat}
          userType={userType} setUserType={setUserType}
          sourceFilter={sourceFilter} setSourceFilter={setSourceFilter}
          responseLanguage={responseLanguage} setResponseLanguage={setResponseLanguage}
          topK={topK} setTopK={setTopK}
          isLoading={loading}
        />

        <div className="flex-1 flex flex-col relative min-h-0 md:h-[calc(100vh-73px)]">
          <div className="flex-1 overflow-y-auto pb-32 pt-4 sm:pt-8 w-full flex flex-col items-center">
            {messages.length === 0 ? (
              <div className="w-full max-w-5xl px-3 sm:px-4 flex flex-col items-center gap-4 sm:gap-6 py-6 sm:py-10">
                <div className="text-center mb-2">
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-black text-white mb-3 sm:mb-4 mt-4 sm:mt-8">
                    LexMind <span className="text-[var(--gold)]">Assistant</span>
                  </h1>
                  <p className="text-[var(--fog)] font-mono text-[0.7rem] sm:text-sm uppercase tracking-widest">
                    Your Copilot for Indian Financial Law
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 w-full max-w-3xl">
                  {[
                    "What are the penalties for insider trading under SEBI?",
                    "Explain the guidelines for wilful defaulters outlined by RBI.",
                    "Summarize the key compliance requirements under the PMLA.",
                    "What are the capital adequacy norms for commercial banks?"
                  ].map((presetQuery, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleQuerySubmit(presetQuery)}
                      disabled={loading}
                      className="text-left bg-white/5 border border-white/10 p-3 sm:p-4 rounded-xl text-[var(--parchment)] text-[0.82rem] sm:text-sm font-sans transition-all hover:bg-white/10 hover:border-[var(--gold)]/40 disabled:opacity-50 active:scale-[0.98]"
                    >
                      {presetQuery}
                    </button>
                  ))}
                </div>

                <div className="w-full max-w-3xl">
                  <QueryForm onSubmit={handleQuerySubmit} isLoading={loading} />
                </div>
                
                <div className="w-full">
                  <About />
                </div>
              </div>
            ) : (
              <div className="w-full max-w-5xl px-3 sm:px-4 flex flex-col gap-4 sm:gap-8">
                {messages.map((msg, idx) => (
                  <div key={msg.id} className={`w-full flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    {msg.role === 'user' ? (
                      <div className="bg-[#1a1a1a] text-[var(--parchment)] max-w-[92%] sm:max-w-[85%] px-4 sm:px-6 py-3 sm:py-4 rounded-2xl rounded-tr-sm border border-white/5 shadow text-[0.88rem] sm:text-[0.95rem]">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="w-full max-w-5xl pt-2 sm:pt-4">
                         {/* Show loading state specifically before any content or sources are resolved */}
                         {loading && idx === messages.length - 1 && !msg.content && !msg.sources ? (
                           <LoadingState />
                         ) : (
                           <ResponsePanel 
                              content={msg.content} 
                              sources={msg.sources} 
                              topK={msg.topK} 
                              userType={msg.userType} 
                              responseLanguage={msg.responseLanguage} 
                            />
                         )}
                      </div>
                    )}
                  </div>
                ))}

                {error && (
                  <div className="w-full max-w-5xl">
                    <ErrorCard error={error} />
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {/* Sticky Input Bar at Bottom if chat is active */}
          {messages.length > 0 && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[var(--ink)] via-[var(--ink)] to-transparent pt-6 sm:pt-10 pb-4 sm:pb-6 px-3 sm:px-4">
              <div className="max-w-4xl mx-auto w-full">
                <QueryForm onSubmit={handleQuerySubmit} isLoading={loading} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
