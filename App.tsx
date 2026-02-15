
import React, { useState, useEffect, useRef } from 'react';
import { findBestDeals } from './services/geminiService';
import { SearchResult, AppState, RetailerTotal } from './types';
import { DealCard } from './components/DealCard';
import { LoadingDeal } from './components/LoadingDeal';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function App() {
  const [searchInput, setSearchInput] = useState('');
  const [location, setLocation] = useState('Raipur, Chhattisgarh');
  const [showBundleModal, setShowBundleModal] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const [isVideoGenerating, setIsVideoGenerating] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  
  const [state, setState] = useState<AppState>({
    isSearching: false,
    results: null,
    error: null,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const runDemo = async () => {
    setIsDemoMode(true);
    setState({ isSearching: false, results: null, error: null });
    setSearchInput('');
    setDemoStep(1);

    const query = "Smartwatch, AirPods, Charger";
    for (let i = 0; i <= query.length; i++) {
      await new Promise(r => setTimeout(r, 70));
      setSearchInput(query.substring(0, i));
    }

    await new Promise(r => setTimeout(r, 500));
    setDemoStep(2);
    setState(prev => ({ ...prev, isSearching: true }));
    await new Promise(r => setTimeout(r, 2000));
    
    const demoResults: SearchResult = {
      query: query,
      summary: "Comparison complete. Amazon India offers the best cumulative price for your electronics basket in Raipur.",
      sources: [],
      deals: [
        { itemName: "Smartwatch Series 9", price: "₹32,999", retailer: "Amazon India", confidence: "High", currency: "INR", description: "Latest model with health tracking.", link: "#" },
        { itemName: "AirPods Pro Gen 2", price: "₹19,499", retailer: "Flipkart", confidence: "High", currency: "INR", description: "Active Noise Cancellation active.", link: "#" },
        { itemName: "20W USB-C Charger", price: "₹1,499", retailer: "Amazon India", confidence: "High", currency: "INR", description: "Original Apple power adapter.", link: "#" }
      ],
      retailerTotals: [
        { retailer: "Amazon India", total: 53997, itemCount: 3, currency: "INR", itemsFound: ["Smartwatch", "AirPods", "Charger"] },
        { retailer: "Flipkart", total: 55400, itemCount: 3, currency: "INR", itemsFound: ["Smartwatch", "AirPods", "Charger"] },
        { retailer: "Reliance Digital", total: 56200, itemCount: 2, currency: "INR", itemsFound: ["Smartwatch", "Charger"] }
      ]
    };

    setState({ isSearching: false, results: demoResults, error: null });
    setDemoStep(3);
  };

  const stopDemo = () => {
    setIsDemoMode(false);
    setDemoStep(0);
    setState({ isSearching: false, results: null, error: null });
    setSearchInput('');
  };

  // Browser-Native "JSON to Video" Engine
  const generateVideoSignage = async (winner: RetailerTotal) => {
    setIsVideoGenerating(true);
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920; // Portrait Mobile/Signage Aspect Ratio
    const ctx = canvas.getContext('2d')!;
    
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    const chunks: Blob[] = [];
    
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/mp4' }); // Browsers often treat webm as mp4 if renamed, but better to keep blob
      const url = URL.createObjectURL(blob);
      setGeneratedVideoUrl(url);
      setIsVideoGenerating(false);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `best-deal-${winner.retailer.toLowerCase().replace(/\s/g, '-')}.mp4`;
      a.click();
    };

    recorder.start();

    // Animation Loop
    let frame = 0;
    const totalFrames = 150; // 5 seconds at 30fps

    const renderFrame = () => {
      if (frame >= totalFrames) {
        recorder.stop();
        return;
      }

      // Background Gradient
      const grad = ctx.createLinearGradient(0, 0, 0, 1920);
      grad.addColorStop(0, '#f97316');
      grad.addColorStop(1, '#ea580c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1920);

      // Animated Shapes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.arc(540, 960, 400 + Math.sin(frame * 0.1) * 20, 0, Math.PI * 2);
      ctx.fill();

      // Text Rendering
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      
      // Header
      ctx.font = 'bold 40px Inter, sans-serif';
      ctx.fillText('VERIFIED LOWEST PRICE', 540, 200);

      // Retailer Name
      ctx.font = 'bold 120px Inter, sans-serif';
      ctx.fillText(winner.retailer.toUpperCase(), 540, 450);

      // Price
      const scale = 1 + Math.max(0, Math.sin(frame * 0.2) * 0.05);
      ctx.save();
      ctx.translate(540, 960);
      ctx.scale(scale, scale);
      ctx.font = 'black 280px Inter, sans-serif';
      ctx.fillText(`₹${winner.total.toLocaleString()}`, 0, 0);
      ctx.restore();

      // Footer
      ctx.font = 'bold 50px Inter, sans-serif';
      ctx.fillText(`${winner.itemCount} ITEMS BUNDLE`, 540, 1200);
      
      ctx.font = '30px Inter, sans-serif';
      ctx.fillText(`Market Analysis: ${location}`, 540, 1700);
      ctx.fillText('Generated by Best Deal AI', 540, 1750);

      // Progress bar at bottom
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(100, 1820, 880, 20);
      ctx.fillStyle = 'white';
      ctx.fillRect(100, 1820, (frame / totalFrames) * 880, 20);

      frame++;
      requestAnimationFrame(renderFrame);
    };

    renderFrame();
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchInput.trim() || isDemoMode) return;

    setState(prev => ({ ...prev, isSearching: true, error: null }));
    try {
      const results = await findBestDeals(searchInput, `${location}, India`);
      setState({ isSearching: false, results, error: null });
    } catch (err: any) {
      setState(prev => ({ ...prev, isSearching: false, error: err.message }));
    }
  };

  const copyBundleToClipboard = (rt: RetailerTotal) => {
    const text = `🛍️ *Best Deal Found in ${location}* 🛍️\n\n🏪 Store: *${rt.retailer}*\n💰 Total Basket: *₹${rt.total.toFixed(2)}*\n📦 Items: ${rt.itemCount}\n\n*Included Items:*\n${rt.itemsFound.map(item => `• ${item}`).join('\n')}\n\n_Generated via Best Deal AI_`;
    navigator.clipboard.writeText(text);
    alert('Bundle summary copied to clipboard!');
  };

  const winner = state.results?.retailerTotals?.[0];

  return (
    <div className={`min-h-screen pb-20 transition-colors duration-500 ${isDemoMode ? 'bg-orange-50' : 'bg-gray-50'}`}>
      {isDemoMode && (
        <div className="fixed top-0 left-0 w-full bg-orange-600 text-white text-[10px] font-bold py-1 px-4 z-[100] flex justify-between items-center uppercase tracking-widest shadow-lg">
          <div className="flex items-center">
            <span className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></span>
            Demo Playback: Showing App Capabilities
          </div>
          <button onClick={stopDemo} className="hover:underline">Exit Demo</button>
        </div>
      )}

      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="bg-orange-500 p-2 rounded-lg mr-3 shadow-sm">
                <i className="fas fa-shopping-basket text-white text-xl"></i>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 leading-none">Best Deal AI</h1>
                <div className="flex items-center mt-1">
                  <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded uppercase tracking-wider">PWA Native</span>
                </div>
              </div>
            </div>
            <div className="flex items-center bg-gray-100 px-3 py-1.5 rounded-full border border-gray-200">
              <i className="fas fa-location-dot text-orange-500 mr-2 text-sm"></i>
              <input 
                type="text" 
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="bg-transparent text-sm font-semibold text-gray-700 outline-none w-40"
                disabled={isDemoMode}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <section className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6 tracking-tight leading-tight">
            The Lowest <span className="text-orange-500">Basket Bundle</span>.
          </h2>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
            Compare total costs across all Indian retailers and generate a video signage bundle.
          </p>

          {!isDemoMode && (
            <div className="flex justify-center gap-4 mb-10">
              <button 
                onClick={runDemo}
                className="inline-flex items-center bg-gray-900 text-white px-8 py-4 rounded-2xl font-bold shadow-xl hover:scale-105 transition-all"
              >
                <i className="fas fa-play-circle mr-3"></i> Watch Live Demo
              </button>
            </div>
          )}

          <div className="max-w-3xl mx-auto">
            <form onSubmit={handleSearch} className="relative group">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="e.g. Rice, Dal, Tea, Sugar"
                className={`w-full pl-6 pr-36 py-5 text-lg rounded-2xl border-2 border-gray-200 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all outline-none bg-white ${isDemoMode && demoStep === 1 ? 'ring-4 ring-orange-200 border-orange-500' : ''}`}
                disabled={state.isSearching || isDemoMode}
              />
              <button
                type="submit"
                disabled={state.isSearching || !searchInput.trim() || isDemoMode}
                className="absolute right-3 top-3 bottom-3 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 text-white px-8 rounded-xl font-bold transition-all shadow-lg"
              >
                {state.isSearching ? <i className="fas fa-spinner fa-spin"></i> : "Compare"}
              </button>
            </form>
          </div>
        </section>

        {(state.isSearching || state.results) && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-5 duration-700">
            {!state.isSearching && state.results?.retailerTotals && state.results.retailerTotals.length > 0 && (
              <section className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-8 border-b border-gray-50 bg-gradient-to-r from-orange-50 to-transparent flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">Cumulative Basket Analysis</h3>
                    <p className="text-gray-600 italic">"{state.results.summary}"</p>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => generateVideoSignage(winner!)}
                      disabled={isVideoGenerating}
                      className="flex-shrink-0 bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center justify-center disabled:opacity-50"
                    >
                      {isVideoGenerating ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-video mr-2"></i>}
                      Generate MP4 Signage
                    </button>
                    <button 
                      onClick={() => setShowBundleModal(true)}
                      className="flex-shrink-0 bg-gray-900 hover:bg-black text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center justify-center"
                    >
                      <i className="fas fa-file-signature mr-2"></i>
                      Bundle Summary
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-8">
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={state.results.retailerTotals} layout="vertical" margin={{ left: 40 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="retailer" type="category" tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: '#fff7ed' }} />
                        <Bar dataKey="total" radius={[0, 8, 8, 0]} barSize={32}>
                          {state.results.retailerTotals.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#f97316' : '#cbd5e1'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-4">
                    {state.results.retailerTotals.map((rt, idx) => (
                      <div key={idx} className={`flex items-center justify-between p-4 rounded-2xl border ${idx === 0 ? 'bg-orange-50 border-orange-200' : 'bg-gray-50 border-gray-100'}`}>
                        <div className="flex items-center">
                          {idx === 0 && <i className="fas fa-crown text-orange-500 mr-3"></i>}
                          <span className="font-bold text-gray-900">{rt.retailer}</span>
                        </div>
                        <span className={`text-xl font-black ${idx === 0 ? 'text-orange-600' : 'text-gray-700'}`}>
                          ₹{rt.total.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {state.isSearching ? Array.from({ length: 3 }).map((_, i) => <LoadingDeal key={i} />) : 
                state.results?.deals.map((deal, idx) => <DealCard key={idx} deal={deal} />)}
            </div>
          </div>
        )}
      </main>

      {showBundleModal && winner && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative">
            <button onClick={() => setShowBundleModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-900"><i className="fas fa-times text-xl"></i></button>
            <div className="p-8 text-center bg-orange-500 text-white">
              <h4 className="text-3xl font-black uppercase">Winner: {winner.retailer}</h4>
              <div className="bg-white/20 rounded-2xl p-6 mt-4">
                <span className="text-6xl font-black">₹{winner.total.toLocaleString()}</span>
              </div>
            </div>
            <div className="p-8">
              <ul className="space-y-2 mb-8">
                {winner.itemsFound.map((item, idx) => (
                  <li key={idx} className="flex items-center text-gray-700 font-medium"><i className="fas fa-check-circle text-orange-500 mr-3"></i>{item}</li>
                ))}
              </ul>
              <button onClick={() => copyBundleToClipboard(winner)} className="w-full bg-gray-900 text-white py-4 rounded-2xl font-bold">Copy Summary</button>
            </div>
          </div>
        </div>
      )}

      {showInstallGuide && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl">
            <h3 className="text-2xl font-bold mb-4">Install Best Deal AI</h3>
            <p className="text-gray-600 mb-6">Access it directly from your home screen.</p>
            <button onClick={() => setShowInstallGuide(false)} className="w-full bg-orange-500 text-white py-4 rounded-2xl font-bold">Got it!</button>
          </div>
        </div>
      )}
    </div>
  );
}
