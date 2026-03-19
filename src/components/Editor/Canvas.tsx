import React, { useEffect, useRef, useState } from 'react';
import * as fabric from 'fabric';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Type, Image as ImageIcon, Square, Circle, MousePointer2, 
  Layers, Download, Save, Trash2, ChevronLeft, ChevronRight,
  Type as FontIcon, Palette, Move, Maximize, Keyboard, Plus
} from 'lucide-react';
import { auth, db } from '../../firebase';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { uploadFont, injectFonts } from '../../services/fontService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Indic Script Virtual Keyboard Data
const INDIC_KEYBOARDS = {
  Malayalam: [
    'അ', 'ആ', 'ഇ', 'ഈ', 'ഉ', 'ഊ', 'ഋ', 'എ', 'ഏ', 'ഐ', 'ഒ', 'ഓ', 'ഔ',
    'ക', 'ഖ', 'ഗ', 'ഘ', 'ങ', 'ച', 'ഛ', 'ജ', 'ഝ', 'ഞ', 'ട', 'ഠ', 'ഡ', 'ഢ', 'ണ',
    'ത', 'ഥ', 'ദ', 'ധ', 'ന', 'പ', 'ഫ', 'ബ', 'ഭ', 'മ', 'യ', 'ര', 'ല', 'വ', 'ശ', 'ഷ', 'സ', 'ഹ', 'ള', 'ഴ', 'റ'
  ],
  Tamil: [
    'அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ',
    'க', 'ங', 'ச', 'ஞ', 'ட', 'ண', 'த', 'ந', 'ப', 'ம', 'ய', 'ர', 'ல', 'வ', 'ழ', 'ள', 'ற', 'ன'
  ]
};

export default function Editor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvas = useRef<fabric.Canvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [activeTab, setActiveTab] = useState<'elements' | 'layers' | 'fonts' | 'templates'>('elements');
  const [isMobile, setIsMobile] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [currentScript, setCurrentScript] = useState<keyof typeof INDIC_KEYBOARDS>('Malayalam');
  const [smartPalette, setSmartPalette] = useState(['#10B981', '#000000', '#FFFFFF']);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const updateSmartPalette = (imageUrl: string) => {
    setSmartPalette(['#10B981', '#059669', '#000000', '#1F2937', '#FFFFFF']);
  };

  const [fonts, setFonts] = useState<any[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    // Load fonts from Firestore
    const q = query(collection(db, 'fonts'));
    return onSnapshot(q, (snapshot) => {
      const fontList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setFonts(fontList);
      injectFonts(fontList);
    });
  }, []);

  const exportCanvas = async () => {
    if (!fabricCanvas.current) return;
    setIsExporting(true);
    
    // Deselect all
    fabricCanvas.current.discardActiveObject();
    fabricCanvas.current.renderAll();

    const dataURL = fabricCanvas.current.toDataURL({
      format: 'png',
      multiplier: 2, // High res
    });

    const link = document.createElement('a');
    link.download = `varnaflow-design-${Date.now()}.png`;
    link.href = dataURL;
    link.click();
    
    setIsExporting(false);
  };

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;
    
    const family = prompt('Enter Font Family Name:');
    if (!family) return;

    try {
      await uploadFont(file, family, auth.currentUser.uid);
      alert('Font uploaded and injected successfully!');
    } catch (error) {
      console.error('Font upload failed:', error);
      alert('Font upload failed.');
    }
  };

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: window.innerWidth - (isMobile ? 0 : 320),
      height: window.innerHeight - (isMobile ? 80 : 64),
      backgroundColor: '#FFFFFF',
      preserveObjectStacking: true,
    });

    fabricCanvas.current = canvas;

    canvas.on('selection:created', (e) => setSelectedObject(e.selected?.[0] || null));
    canvas.on('selection:updated', (e) => setSelectedObject(e.selected?.[0] || null));
    canvas.on('selection:cleared', () => setSelectedObject(null));

    return () => {
      canvas.dispose();
    };
  }, [isMobile]);

  const addText = (text = 'VarnaFlow') => {
    const itext = new fabric.IText(text, {
      left: 100,
      top: 100,
      fontFamily: 'Inter',
      fill: '#000000',
      fontSize: 40,
    });
    fabricCanvas.current?.add(itext);
    fabricCanvas.current?.setActiveObject(itext);
  };

  const addRect = () => {
    const rect = new fabric.Rect({
      left: 100,
      top: 100,
      fill: '#10B981',
      width: 100,
      height: 100,
    });
    fabricCanvas.current?.add(rect);
    fabricCanvas.current?.setActiveObject(rect);
  };

  const addCircle = () => {
    const circle = new fabric.Circle({
      left: 100,
      top: 100,
      fill: '#000000',
      radius: 50,
    });
    fabricCanvas.current?.add(circle);
    fabricCanvas.current?.setActiveObject(circle);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (f) => {
      const data = f.target?.result as string;
      updateSmartPalette(data);
      fabric.Image.fromURL(data).then((img) => {
        img.scaleToWidth(200);
        fabricCanvas.current?.add(img);
        fabricCanvas.current?.centerObject(img);
        fabricCanvas.current?.renderAll();
      });
    };
    reader.readAsDataURL(file);
  };

  const deleteSelected = () => {
    const active = fabricCanvas.current?.getActiveObject();
    if (active) {
      fabricCanvas.current?.remove(active);
      fabricCanvas.current?.discardActiveObject();
      fabricCanvas.current?.renderAll();
    }
  };

  const insertChar = (char: string) => {
    const active = fabricCanvas.current?.getActiveObject();
    if (active instanceof fabric.IText) {
      active.insertChars(char);
      fabricCanvas.current?.renderAll();
    } else {
      addText(char);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#F9FAFB] text-black font-sans overflow-hidden">
      {/* Top Navigation */}
      <header className="h-16 border-b border-black/5 bg-white flex items-center justify-between px-6 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#10B981] rounded-lg flex items-center justify-center">
            <Palette className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">VarnaFlow</h1>
        </div>

        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 px-4 py-2 text-sm font-medium hover:bg-black/5 rounded-lg transition-colors">
            <Save className="w-4 h-4" />
            Save
          </button>
          <button 
            onClick={exportCanvas}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 bg-black text-white text-sm font-medium rounded-lg hover:bg-black/90 transition-colors disabled:opacity-50"
          >
            {isExporting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Download className="w-4 h-4" />}
            Export
          </button>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Desktop Sidebar */}
        {!isMobile && (
          <aside className="w-80 border-r border-black/5 bg-white flex flex-col z-40">
            <div className="flex border-b border-black/5">
              {(['elements', 'layers', 'fonts', 'templates'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "flex-1 py-4 text-xs font-bold uppercase tracking-widest transition-colors",
                    activeTab === tab ? "text-[#10B981] border-b-2 border-[#10B981]" : "text-black/40 hover:text-black"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'elements' && (
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => addText()} className="flex flex-col items-center justify-center p-4 border border-black/5 rounded-xl hover:border-[#10B981] hover:bg-[#10B981]/5 transition-all group">
                    <Type className="w-6 h-6 mb-2 group-hover:text-[#10B981]" />
                    <span className="text-xs font-medium">Text</span>
                  </button>
                  <button onClick={addRect} className="flex flex-col items-center justify-center p-4 border border-black/5 rounded-xl hover:border-[#10B981] hover:bg-[#10B981]/5 transition-all group">
                    <Square className="w-6 h-6 mb-2 group-hover:text-[#10B981]" />
                    <span className="text-xs font-medium">Rectangle</span>
                  </button>
                  <button onClick={addCircle} className="flex flex-col items-center justify-center p-4 border border-black/5 rounded-xl hover:border-[#10B981] hover:bg-[#10B981]/5 transition-all group">
                    <Circle className="w-6 h-6 mb-2 group-hover:text-[#10B981]" />
                    <span className="text-xs font-medium">Circle</span>
                  </button>
                  <label className="flex flex-col items-center justify-center p-4 border border-black/5 rounded-xl hover:border-[#10B981] hover:bg-[#10B981]/5 transition-all group cursor-pointer">
                    <ImageIcon className="w-6 h-6 mb-2 group-hover:text-[#10B981]" />
                    <span className="text-xs font-medium">Image</span>
                    <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" />
                  </label>
                </div>
              )}
              
              {activeTab === 'fonts' && (
                <div className="space-y-4">
                  <div className="p-4 bg-black/5 rounded-xl">
                    <h3 className="text-xs font-bold uppercase tracking-widest mb-3">Admin Font Vault</h3>
                    <label className="w-full flex items-center justify-center gap-2 py-2 bg-white border border-black/10 rounded-lg text-xs font-medium hover:border-[#10B981] transition-colors cursor-pointer">
                      <Plus className="w-3 h-3" />
                      Upload .ttf / .otf
                      <input type="file" className="hidden" onChange={handleFontUpload} accept=".ttf,.otf,.woff,.woff2" />
                    </label>
                  </div>
                  <div className="space-y-2">
                    {fonts.map(font => (
                      <button 
                        key={font.id} 
                        onClick={() => {
                          const active = fabricCanvas.current?.getActiveObject();
                          if (active instanceof fabric.IText) {
                            active.set('fontFamily', font.family);
                            fabricCanvas.current?.renderAll();
                          }
                        }}
                        className="w-full text-left p-3 hover:bg-black/5 rounded-lg transition-colors text-sm"
                        style={{ fontFamily: font.family }}
                      >
                        {font.family}
                      </button>
                    ))}
                    {['Inter'].map(font => (
                      <button 
                        key={font} 
                        onClick={() => {
                          const active = fabricCanvas.current?.getActiveObject();
                          if (active instanceof fabric.IText) {
                            active.set('fontFamily', font);
                            fabricCanvas.current?.renderAll();
                          }
                        }}
                        className="w-full text-left p-3 hover:bg-black/5 rounded-lg transition-colors text-sm"
                        style={{ fontFamily: font }}
                      >
                        {font}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Main Canvas Area */}
        <main className="flex-1 relative bg-[#E5E7EB] flex items-center justify-center overflow-hidden">
          <div className="shadow-2xl bg-white">
            <canvas ref={canvasRef} />
          </div>

          {/* Magic Toolbar (Context Menu) */}
          <AnimatePresence>
            {selectedObject && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-black text-white px-6 py-3 rounded-full flex items-center gap-6 shadow-2xl z-50"
              >
                <div className="flex items-center gap-2 border-r border-white/20 pr-6">
                  <button onClick={() => fabricCanvas.current?.bringToFront(selectedObject)} title="Bring to Front">
                    <Layers className="w-4 h-4" />
                  </button>
                  <button onClick={deleteSelected} className="text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {selectedObject.type === 'i-text' && (
                  <div className="flex items-center gap-4">
                    <button onClick={() => setShowKeyboard(!showKeyboard)} className={cn("p-1 rounded", showKeyboard && "bg-[#10B981]")}>
                      <Keyboard className="w-4 h-4" />
                    </button>
                    <div className="flex gap-1">
                      {smartPalette.map(color => (
                        <button 
                          key={color} 
                          onClick={() => {
                            selectedObject.set('fill', color);
                            fabricCanvas.current?.renderAll();
                          }}
                          className="w-6 h-6 rounded-full border border-white/20" 
                          style={{ backgroundColor: color }} 
                        />
                      ))}
                    </div>
                  </div>
                )}

                {selectedObject.type !== 'i-text' && (
                  <div className="flex items-center gap-4">
                    <div className="flex gap-1">
                      {smartPalette.map(color => (
                        <button 
                          key={color} 
                          onClick={() => {
                            selectedObject.set('fill', color);
                            fabricCanvas.current?.renderAll();
                          }}
                          className="w-6 h-6 rounded-full border border-white/20" 
                          style={{ backgroundColor: color }} 
                        />
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Virtual Keyboard */}
          <AnimatePresence>
            {showKeyboard && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-black/10 p-6 rounded-2xl shadow-2xl w-[600px] z-[100]"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex gap-2">
                    {(Object.keys(INDIC_KEYBOARDS) as Array<keyof typeof INDIC_KEYBOARDS>).map(script => (
                      <button
                        key={script}
                        onClick={() => setCurrentScript(script)}
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-bold transition-colors",
                          currentScript === script ? "bg-[#10B981] text-white" : "bg-black/5 text-black"
                        )}
                      >
                        {script}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setShowKeyboard(false)} className="text-black/40 hover:text-black">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid grid-cols-10 gap-2">
                  {INDIC_KEYBOARDS[currentScript].map(char => (
                    <button
                      key={char}
                      onClick={() => insertChar(char)}
                      className="aspect-square flex items-center justify-center border border-black/5 rounded-lg hover:bg-[#10B981] hover:text-white transition-all text-lg font-medium"
                    >
                      {char}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Sheet Toolset */}
        {isMobile && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-black/5 px-4 py-3 flex items-center justify-around z-50">
            <button onClick={() => addText()} className="flex flex-col items-center gap-1">
              <Type className="w-5 h-5" />
              <span className="text-[10px] font-medium">Text</span>
            </button>
            <button onClick={addRect} className="flex flex-col items-center gap-1">
              <Square className="w-5 h-5" />
              <span className="text-[10px] font-medium">Shape</span>
            </button>
            <label className="flex flex-col items-center gap-1 cursor-pointer">
              <ImageIcon className="w-5 h-5" />
              <span className="text-[10px] font-medium">Image</span>
              <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" />
            </label>
            <button className="flex flex-col items-center gap-1">
              <Layers className="w-5 h-5" />
              <span className="text-[10px] font-medium">Layers</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
