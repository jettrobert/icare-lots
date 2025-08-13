"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import parcelsData from "@/data/parcels.json";


type Parcel = {
  lotId: string;
  status: "available" | "unavailable";
  areaM2?: number;
  priceBrl?: number;
};

export default function Home() {
  const [svgHtml, setSvgHtml] = useState<string>("");
  const [hover, setHover] = useState<{ lotId: string; x: number; y: number } | null>(null);
  const [selectedLot, setSelectedLot] = useState<Parcel | { lotId: string; status: "available" } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [modalStep, setModalStep] = useState(1);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showLanding, setShowLanding] = useState(true);

  // Only these lots are selectable/available (matching what exists in the SVG)
  const allowedLots = useMemo(() => new Set(["1466", "1486", "1594", "1506", "1490", "1498"]), []);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Map lotId -> parcel data (from JSON)
  const statusById = useMemo(() => {
    const m = new Map<string, Parcel>();
    (parcelsData as Parcel[]).forEach((p) => m.set(p.lotId, p));
    return m;
  }, []);

  // Load the inline SVG so we can bind events to its shapes
  const svgRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    fetch("/assets/overlay-tagged.svg")
      .then((r) => r.text())
      .then((txt) => {
        setSvgHtml(txt);
        // Simulate loading time and then show landing screen
        setTimeout(() => {
          setIsLoading(false);
        }, 2000);
      });
  }, []);

  // Handle landing screen button click
  const handleFindParadise = () => {
    setShowLanding(false);
  };

  // Add interactivity to lots
  useEffect(() => {
    if (!mounted || !svgHtml) return;
    
    const root = svgRef.current;
    if (!root) return;
    
    // Additional check to ensure DOM is fully ready
    if (typeof window === 'undefined') return;

    // Wait for the SVG to be rendered in the DOM
    const timer = setTimeout(() => {
      console.log("Timer fired, checking for SVG elements...");
      console.log("Root element:", root);
      console.log("Root innerHTML length:", root?.innerHTML?.length || 0);
      
      // Get ALL parcels with data-lot-id
      const allParcels = root.querySelectorAll<SVGGraphicsElement>("g[data-lot-id]");
      
      console.log("Found parcels with data-lot-id:", allParcels.length);
      
      // Let's also check for any g elements or other clickable areas
      const allGroups = root.querySelectorAll<SVGGraphicsElement>("g");
      console.log("Total g elements found:", allGroups.length);
      
      // Check if SVG is actually loaded
      const svgElement = root.querySelector("svg");
      console.log("SVG element found:", !!svgElement);
      
      if (allParcels.length === 0) {
        console.log("No parcels found with data-lot-id");
        // Let's try a broader search to see what's in there
        const allElements = root.querySelectorAll("*");
        console.log("Total elements in root:", allElements.length);
        
        // Check first few elements
        for (let i = 0; i < Math.min(5, allElements.length); i++) {
          const el = allElements[i];
          console.log(`Element ${i}:`, el.tagName, el.id, el.getAttribute("data-lot-id"));
        }
        return;
      }

      // Enforce whitelist availability and visual styles
      allParcels.forEach((el) => {
        const lotId = (el.getAttribute("data-lot-id") || "").trim();
        const isAllowed = allowedLots.has(lotId);
        
        console.log(`Processing lot ${lotId}, allowed: ${isAllowed}`);
        
        // Clear all availability classes first, then set the correct one
        el.classList.remove("available", "unavailable");
        
        if (isAllowed) {
          el.classList.add("available");
          el.style.cursor = "pointer";
        } else {
          el.classList.add("unavailable");
          el.style.cursor = "default";
        }
      });

      const handleMouseEnter = (e: MouseEvent) => {
        console.log("Mouse enter triggered");
        const el = e.currentTarget as SVGGraphicsElement;
        const lotId = (el.getAttribute("data-lot-id") || "").trim();
        console.log("Mouse enter on lot:", lotId);
        const rect = root.getBoundingClientRect();
        setHover({
          lotId,
          x: e.clientX - rect.left + 10,
          y: e.clientY - rect.top + 10,
        });
      };

      const handleMouseMove = (e: MouseEvent) => {
        const el = e.currentTarget as SVGGraphicsElement;
        const lotId = (el.getAttribute("data-lot-id") || "").trim();
        const rect = root.getBoundingClientRect();
        setHover({
          lotId,
          x: e.clientX - rect.left + 10,
          y: e.clientY - rect.top + 10,
        });
      };

      const handleMouseLeave = () => {
        console.log("Mouse leave triggered");
        setHover(null);
      };

      const handleClick = (e: MouseEvent) => {
        const el = e.currentTarget as SVGGraphicsElement;
        const lotId = (el.getAttribute("data-lot-id") || "").trim();
        
        // Only handle clicks on available lots
        if (!el.classList.contains("available")) return;
        
        // Use JSON data if present; otherwise assume available
        const fromJson = statusById.get(lotId);
        if (fromJson && fromJson.status === "available") {
          setSelectedLot(fromJson);
        } else if (allowedLots.has(lotId)) {
          setSelectedLot({ lotId, status: "available" });
        }
        setHover(null);
      };

      // Add a general click handler to the root to test if any clicks work
      const rootClickHandler = (e: MouseEvent) => {
        console.log("Root click detected!", e.target);
        console.log("Target tagName:", (e.target as Element)?.tagName);
        console.log("Target id:", (e.target as Element)?.id);
        console.log("Target data-lot-id:", (e.target as Element)?.getAttribute?.("data-lot-id"));
        
        // Find the parent g element with data-lot-id
        let target = e.target as Element;
        while (target && target !== root) {
          const lotId = target.getAttribute("data-lot-id");
          if (lotId) {
            console.log("Found parent with data-lot-id:", lotId);
            console.log("Parent element:", target);
            console.log("Is allowed lot:", allowedLots.has(lotId));
            
            // Check if this lot is allowed and open modal
            if (allowedLots.has(lotId)) {
              console.log("Opening modal for lot:", lotId);
                const fromJson = statusById.get(lotId);
                if (fromJson && fromJson.status === "available") {
                  setSelectedLot(fromJson);
              } else {
                  setSelectedLot({ lotId, status: "available" });
                }
                setModalOpen(true);
              setModalStep(1); // Reset to first step
              setSelectedModel(null); // Reset selections
              setSelectedAddons([]);
                setHover(null);
            }
            break;
          }
          target = target.parentElement as Element;
        }
      };
      
      root.addEventListener('click', rootClickHandler);

      // Store handlers for cleanup
      const eventHandlers = new Map();

      // Add direct event listeners to each parcel
      allParcels.forEach((el) => {
        const lotId = (el.getAttribute("data-lot-id") || "").trim();
        
        const handleMouseEnter = (e: MouseEvent) => {
          console.log("Mouse enter on lot:", lotId);
          const rect = root.getBoundingClientRect();
          setHover({
            lotId,
            x: e.clientX - rect.left + 10,
            y: e.clientY - rect.top + 10,
          });
        };

        const handleMouseLeave = () => {
          console.log("Mouse leave on lot:", lotId);
          setHover(null);
        };

        const handleClick = (e: MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          console.log("Click detected on lot:", lotId);
          console.log("Element classes:", el.classList.toString());
          console.log("Is available:", el.classList.contains('available'));
          
          // Only handle clicks on available lots
          if (allowedLots.has(lotId)) {
            console.log("Opening modal for lot:", lotId);
            const fromJson = statusById.get(lotId);
            if (fromJson && fromJson.status === "available") {
              setSelectedLot(fromJson);
            } else {
              setSelectedLot({ lotId, status: "available" });
            }
            setModalOpen(true);
            setHover(null);
          } else {
            console.log("Lot not available, click ignored");
          }
        };

        // Store handlers for cleanup
        eventHandlers.set(el, { handleMouseEnter, handleMouseLeave, handleClick });

        el.addEventListener('mouseenter', handleMouseEnter);
        el.addEventListener('mouseleave', handleMouseLeave);
        el.addEventListener('click', handleClick);
      });
      
      // Return cleanup function
      return () => {
        root.removeEventListener('click', rootClickHandler);
        allParcels.forEach((el) => {
          const handlers = eventHandlers.get(el);
          if (handlers) {
            el.removeEventListener('mouseenter', handlers.handleMouseEnter);
            el.removeEventListener('mouseleave', handlers.handleMouseLeave);
            el.removeEventListener('click', handlers.handleClick);
          }
        });
      };
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [mounted, svgHtml, statusById, allowedLots]);



  if (!mounted) {
    return (
      <div style={{ 
        backgroundColor: '#2b4331', 
        height: '100vh', 
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ color: 'rgba(255,255,255,0.6)' }}>Loading map...</div>
      </div>
    );
  }

  return (
    <>
      {/* Landing Screen Overlay */}
      {showLanding && (
        <div style={{ 
          backgroundColor: '#2b4331', 
          height: '100vh', 
          width: '100vw',
          overflow: 'hidden',
          position: 'fixed',
          top: 0,
          left: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          zIndex: 1000
        }}>
          {/* Paradiso Logo */}
          <div style={{
            width: '300px',
            height: 'auto',
            marginBottom: '40px'
          }}>
            <img 
              src="/assets/paradiso-logo.svg" 
              alt="Paradiso Logo" 
              style={{
                width: '100%',
                height: 'auto',
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.4))'
              }}
            />
          </div>

          {/* Loading Text or Find Paradise Button */}
          {isLoading ? (
            <div style={{
              fontSize: '24px',
              fontWeight: '300',
              opacity: 0.8,
              animation: 'pulse 2s infinite'
            }}>
              Loading...
            </div>
          ) : (
            <button
              onClick={handleFindParadise}
              style={{
                fontSize: '20px',
                fontWeight: '500',
                padding: '16px 32px',
                backgroundColor: 'rgba(255,255,255,0.1)',
                border: '2px solid rgba(255,255,255,0.3)',
                borderRadius: '100px',
                color: 'white',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.5)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Find Your Paradise →
            </button>
          )}

          {/* CSS Animations */}
          <style>{`
            @keyframes pulse {
              0%, 100% { opacity: 0.8; }
              50% { opacity: 0.4; }
          }
          `}</style>
        </div>
      )}

      {/* Main App Content */}
      <div style={{ 
        backgroundColor: '#2b4331', 
        height: '100vh', 
        width: '100vw',
        overflow: 'hidden',
        position: 'fixed',
        top: 0,
        left: 0
      }}>
        {/* Logo */}
        <div style={{
          position: 'absolute',
          top: '100px',
          left: '100px',
          zIndex: 10,
          width: '200px',
          height: 'auto'
        }}>
          <img 
            src="/assets/paradiso-logo.svg" 
            alt="Paradiso Logo" 
            style={{
              width: '100%',
              height: 'auto',
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
            }}
          />
        </div>

        {/* Full screen SVG map */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          padding: '20px',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div
            ref={svgRef}
            onMouseLeave={() => setHover(null)}
            style={{ 
              width: '100%', 
              height: '100%',
              overflow: 'hidden'
            }}
            dangerouslySetInnerHTML={{ __html: svgHtml }}
          />
        </div>
          
        {/* Tooltip */}
        {hover && (
          <div
            className="absolute z-20 rounded-md bg-white/95 text-neutral-900 text-sm px-2 py-1 shadow pointer-events-none"
            style={{ left: hover.x, top: hover.y }}
          >
            Lot {hover.lotId} — {allowedLots.has(hover.lotId) ? "available" : "unavailable"}
          </div>
        )}

        {/* Modal */}
        {modalOpen && selectedLot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                     <div className="bg-gray-50 rounded-lg w-3/4 h-3/4 relative overflow-auto" style={{ padding: '64px' }}>
            {/* X button in top right corner */}
              <button
                onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-full p-1 transition-colors w-8 h-8 flex items-center justify-center"
              >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            
                          {/* Modal header */}
              <div className="mb-10">
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">Lot {selectedLot.lotId}</h2>
                <div className="flex items-center mt-4 text-sm text-gray-500">
                  <span className={`${modalStep >= 1 ? 'text-blue-600' : ''}`}>Model</span>
                  <span className="mx-3">→</span>
                  <span className={`${modalStep >= 2 ? 'text-blue-600' : ''}`}>Customize</span>
                  <span className="mx-3">→</span>
                  <span className={`${modalStep >= 3 ? 'text-blue-600' : ''}`}>Add-ons</span>
                  <span className="mx-3">→</span>
                  <span className={`${modalStep >= 4 ? 'text-blue-600' : ''}`}>Reserve</span>
                </div>
              </div>
            
            {/* Step 1: Model Selection */}
            {modalStep === 1 && (
              <div className="flex flex-col h-full">
                <div className="flex flex-col items-center justify-center flex-1">
                  <h3 className="text-xl font-semibold text-gray-800 mb-10">Select your model:</h3>
                  <div className="flex gap-8 justify-center">
                    {['Model A', 'Model B', 'Model C'].map((model) => (
                      <div
                        key={model}
                        onClick={() => {
                          setSelectedModel(model);
                          setModalStep(2);
                        }}
                        className="bg-white border-2 border-gray-200 hover:border-blue-500 rounded-lg p-8 w-52 h-72 flex flex-col items-center justify-center cursor-pointer transition-all hover:shadow-lg"
                      >
                        <div className="w-24 h-24 bg-gray-300 rounded-lg mb-6"></div>
                        <h4 className="font-semibold text-gray-800 text-lg mb-3">{model}</h4>
                        <p className="text-sm text-gray-600 text-center">Starting at $350k</p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}
            
            {/* Step 2: Model Preview & Customization */}
            {modalStep === 2 && selectedModel && (
              <div className="h-full flex flex-col">
                <h3 className="text-xl font-semibold text-gray-800 mb-8">{selectedModel} Preview</h3>
                
                {/* Main content area */}
                <div className="flex gap-10 flex-1 min-h-0">
                  <div className="flex-1 flex flex-col">
                    {/* Main image area with thumbnail selector */}
                    <div className="flex gap-6 mb-8">
                      <div className="flex-1">
                        <div className="bg-gray-300 rounded-lg h-96 flex items-center justify-center">
                          <span className="text-gray-600 text-lg">House Preview Image</span>
                        </div>
                      </div>
                      <div className="w-24">
                        <div className="bg-gray-400 rounded-lg h-20 cursor-pointer border-2 border-blue-500 flex items-center justify-center" style={{ marginBottom: '20px' }}>
                          <span className="text-white text-sm font-medium">1</span>
                        </div>
                        <div className="bg-gray-300 rounded-lg h-20 cursor-pointer hover:bg-gray-400 flex items-center justify-center" style={{ marginBottom: '20px' }}>
                          <span className="text-gray-600 text-sm">2</span>
                        </div>
                        <div className="bg-gray-300 rounded-lg h-20 cursor-pointer hover:bg-gray-400 flex items-center justify-center">
                          <span className="text-gray-600 text-sm">3</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Description in scrollable area - fixed height */}
                    <div className="bg-white rounded-lg p-6 h-52 mt-10 w-full">
                      <h4 className="font-semibold text-gray-800 mb-4 text-lg">Description</h4>
                      <div className="h-36 overflow-y-auto pr-3">
                        <ul className="text-sm text-gray-600 space-y-3">
                          <li>• 3 bedrooms, 2 bathrooms</li>
                          <li>• 1,800 sq ft total living space</li>
                          <li>• Open floor plan design</li>
                          <li>• Modern kitchen with island</li>
                          <li>• Master suite with walk-in closet</li>
                          <li>• Energy efficient windows</li>
                          <li>• Covered front porch</li>
                          <li>• Two-car garage</li>
                          <li>• Landscaping package included</li>
                          <li>• Smart home pre-wiring</li>
                          <li>• Hardwood floors throughout main areas</li>
                          <li>• Granite countertops in kitchen</li>
                          <li>• Stainless steel appliance package</li>
                          <li>• Full basement with egress window</li>
                          <li>• Central air conditioning and heating</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                  
                  <div className="w-80">
                    <h4 className="font-semibold text-gray-800 mb-8 text-lg">Customization Options</h4>
                    
                    {/* Flooring Options */}
                    <div className="mb-10">
                      <h5 className="font-medium text-gray-700 mb-6">Flooring</h5>
                      <div className="flex gap-6 justify-start">
                        <div className="text-center cursor-pointer">
                          <div className="w-20 h-20 bg-gray-400 rounded-full mb-3 hover:bg-gray-500 transition-colors"></div>
                          <div className="text-sm text-gray-700 font-medium">Hardwood</div>
                          <div className="text-sm text-blue-600 font-semibold">+$5k</div>
                        </div>
                        <div className="text-center cursor-pointer">
                          <div className="w-20 h-20 bg-gray-400 rounded-full mb-3 hover:bg-gray-500 transition-colors"></div>
                          <div className="text-sm text-gray-700 font-medium">Tile</div>
                          <div className="text-sm text-blue-600 font-semibold">+$3k</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Kitchen Options */}
                    <div className="mb-10">
                      <h5 className="font-medium text-gray-700 mb-6">Kitchen Countertops</h5>
                      <div className="flex gap-6 justify-start">
                        <div className="text-center cursor-pointer">
                          <div className="w-20 h-20 bg-gray-400 rounded-full mb-3 hover:bg-gray-500 transition-colors"></div>
                          <div className="text-sm text-gray-700 font-medium">Granite</div>
                          <div className="text-sm text-blue-600 font-semibold">+$8k</div>
                        </div>
                        <div className="text-center cursor-pointer">
                          <div className="w-20 h-20 bg-gray-400 rounded-full mb-3 hover:bg-gray-500 transition-colors"></div>
                          <div className="text-sm text-gray-700 font-medium">Quartz</div>
                          <div className="text-sm text-blue-600 font-semibold">+$12k</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Fixed buttons at bottom */}
                <div className="flex justify-end gap-6 mt-6 pt-4">
                  <button
                    onClick={() => setModalStep(1)}
                    style={{
                      backgroundColor: '#ffffff00',
                      color: '#374151',
                      width: '8.5em',
                      height: '2.9em',
                      border: '#d1d5db 0.2em solid',
                      borderRadius: '11px',
                      textAlign: 'center',
                      transition: 'all 0.6s ease',
                      cursor: 'pointer',
                      fontSize: '1.125rem',
                      fontWeight: '600'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#d1d5db';
                      e.currentTarget.style.color = '#374151';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#ffffff00';
                      e.currentTarget.style.color = '#374151';
                    }}
                  >
                    <span style={{ margin: '0 1.5em' }}>Back</span>
                  </button>
                  <button
                    onClick={() => setModalStep(3)}
                    style={{
                      backgroundColor: '#ffffff00',
                      color: '#2563eb',
                      width: '8.5em',
                      height: '2.9em',
                      border: '#2563eb 0.2em solid',
                      borderRadius: '11px',
                      textAlign: 'center',
                      transition: 'all 0.6s ease',
                      cursor: 'pointer',
                      fontSize: '1.125rem',
                      fontWeight: '600',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#2563eb';
                      e.currentTarget.style.color = '#ffffff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#ffffff00';
                      e.currentTarget.style.color = '#2563eb';
                    }}
                  >
                    <svg 
                      style={{
                        width: '1.6em',
                        position: 'absolute',
                        display: 'flex',
                        transition: 'all 0.6s ease',
                        left: '50%',
                        top: '50%',
                        transform: 'translate(-50%, -50%)'
                      }}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
            
            {/* Step 3: Additional Add-ons */}
            {modalStep === 3 && (
              <div className="flex flex-col">
                <h3 className="text-xl font-semibold text-gray-800 mb-8">Additional add-ons</h3>
                <div className="grid grid-cols-3 gap-6 mb-12">
                  {[
                    { name: 'Pool', price: '$25k', description: 'In-ground swimming pool' },
                    { name: 'Garage', price: '$15k', description: '2-car attached garage' },
                    { name: 'Deck', price: '$8k', description: 'Outdoor wooden deck' },
                    { name: 'Solar Panels', price: '$20k', description: 'Eco-friendly energy' },
                    { name: 'Security System', price: '$3k', description: 'Full home security' },
                    { name: 'Smart Home', price: '$5k', description: 'IoT integration' }
                  ].map((addon) => (
                    <div
                      key={addon.name}
                      onClick={() => {
                        if (selectedAddons.includes(addon.name)) {
                          setSelectedAddons(selectedAddons.filter(a => a !== addon.name));
                        } else {
                          setSelectedAddons([...selectedAddons, addon.name]);
                        }
                      }}
                      className={`bg-white border-2 rounded-lg p-3 cursor-pointer transition-all hover:shadow-lg h-32 ${
                        selectedAddons.includes(addon.name) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="w-full h-12 rounded-lg mb-2" style={{ backgroundColor: selectedAddons.includes(addon.name) ? '#588157' : '#A3B18A' }}></div>
                      <h4 className="font-semibold text-gray-800 text-sm mb-1">{addon.name}</h4>
                      <p className="text-xs text-gray-600 mb-1">{addon.description}</p>
                      <p className="text-sm font-bold text-blue-600">{addon.price}</p>
                    </div>
                  ))}
                </div>
                <div className="h-12"></div>
                <div className="flex justify-end gap-6">
                  <button
                    onClick={() => setModalStep(2)}
                    style={{
                      backgroundColor: '#ffffff00',
                      color: '#374151',
                      width: '8.5em',
                      height: '2.9em',
                      border: '#d1d5db 0.2em solid',
                      borderRadius: '11px',
                      textAlign: 'center',
                      transition: 'all 0.6s ease',
                      cursor: 'pointer',
                      fontSize: '1.125rem',
                      fontWeight: '600'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#d1d5db';
                      e.currentTarget.style.color = '#374151';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#ffffff00';
                      e.currentTarget.style.color = '#374151';
                    }}
                  >
                    <span style={{ margin: '0 1.5em' }}>Back</span>
                  </button>
                  <button
                    onClick={() => setModalStep(4)}
                    style={{
                      backgroundColor: '#ffffff00',
                      color: '#2563eb',
                      width: '8.5em',
                      height: '2.9em',
                      border: '#2563eb 0.2em solid',
                      borderRadius: '11px',
                      textAlign: 'center',
                      transition: 'all 0.6s ease',
                      cursor: 'pointer',
                      fontSize: '1.125rem',
                      fontWeight: '600',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#2563eb';
                      e.currentTarget.style.color = '#ffffff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#ffffff00';
                      e.currentTarget.style.color = '#2563eb';
                    }}
                  >
                    <svg 
                      style={{
                        width: '1.6em',
                        position: 'absolute',
                        display: 'flex',
                        transition: 'all 0.6s ease',
                        left: '50%',
                        top: '50%',
                        transform: 'translate(-50%, -50%)'
                      }}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
            
            {/* Step 4: Reserve Your Place */}
            {modalStep === 4 && (
              <div className="h-full flex flex-col">
                <h3 className="text-xl font-semibold text-gray-800 mb-8">Reserve your place</h3>
                <div className="bg-white rounded-lg p-8 flex-1">
                  <h4 className="font-semibold text-gray-800 mb-6 text-lg">Order Summary</h4>
                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between">
                      <span>Lot {selectedLot.lotId}</span>
                      <span>Selected</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Model:</span>
                      <span>{selectedModel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Base Price:</span>
                      <span>$350,000</span>
                    </div>
                    {selectedAddons.length > 0 && (
                      <>
                        <hr className="my-4" />
                        <div className="font-medium">Add-ons:</div>
                        {selectedAddons.map((addon) => (
                          <div key={addon} className="flex justify-between pl-4">
                            <span>{addon}</span>
                            <span>+ Price</span>
                          </div>
                        ))}
                      </>
                    )}
                    <hr className="my-4" />
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total Estimate:</span>
                      <span>$XXX,XXX</span>
                    </div>
                  </div>
                  
                  <div className="mt-10 flex flex-col items-center">
                    <div className="w-80">
                      <input
                        type="text"
                        placeholder="Full Name"
                        className="w-full p-4 border border-gray-300 rounded-lg text-center text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                      />
                    </div>
                    
                    <div className="h-5"></div>
                    
                    <div className="w-80">
                      <input
                        type="email"
                        placeholder="Email Address"
                        className="w-full p-4 border border-gray-300 rounded-lg text-center text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                      />
                    </div>
                    
                    <div className="h-5"></div>
                    
                    <div className="w-80">
                      <input
                        type="tel"
                        placeholder="Phone Number"
                        className="w-full p-4 border border-gray-300 rounded-lg text-center text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                      />
                    </div>
                    
                    <div className="h-5"></div>
                    
                    <div className="flex justify-center mt-8">
                      <button 
                        className="button"
                        style={{
                          cursor: 'pointer',
                          position: 'relative',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          transition: 'all 0.25s ease',
                          background: 'radial-gradient(65.28% 65.28% at 50% 100%, rgba(223, 113, 255, 0.8) 0%, rgba(223, 113, 255, 0) 100%), linear-gradient(0deg, #7a5af8, #7a5af8)',
                          borderRadius: '0.75rem',
                          border: 'none',
                          outline: 'none',
                                                  padding: '20px 32px',
                        height: '72px',
                        width: '200px'
                        }}
                      >
                        <div className="fold" style={{
                          zIndex: 1,
                          position: 'absolute',
                          top: 0,
                          right: 0,
                          height: '1.5rem',
                          width: '1.5rem',
                          display: 'inline-block',
                          transition: 'all 0.5s ease-in-out',
                          background: 'radial-gradient(100% 75% at 55%, rgba(223, 113, 255, 0.8) 0%, rgba(223, 113, 255, 0) 100%)',
                          boxShadow: '0 0 3px black',
                          borderBottomLeftRadius: '0.75rem',
                          borderTopRightRadius: '0.75rem'
                        }}>
                          <div style={{
                            content: '',
                            position: 'absolute',
                            top: 0,
                            right: 0,
                            width: '150%',
                            height: '150%',
                            transform: 'rotate(45deg) translateX(0%) translateY(-24px)',
                            backgroundColor: '#e8e8e8',
                            pointerEvents: 'none'
                          }}></div>
                        </div>
                        
                        <div className="points_wrapper" style={{
                          overflow: 'hidden',
                          width: '100%',
                          height: '100%',
                          pointerEvents: 'none',
                          position: 'absolute',
                          zIndex: 1
                        }}>
                          {[...Array(10)].map((_, i) => (
                            <div key={i} className="point" style={{
                              bottom: '-10px',
                              position: 'absolute',
                              animation: 'floating-points infinite ease-in-out',
                              pointerEvents: 'none',
                              width: '2px',
                              height: '2px',
                              backgroundColor: '#fff',
                              borderRadius: '9999px',
                              left: `${[10, 30, 25, 44, 50, 75, 88, 58, 98, 65][i]}%`,
                              opacity: [1, 0.7, 0.8, 0.6, 1, 0.5, 0.9, 0.8, 0.6, 1][i],
                              animationDuration: `${[2.35, 2.5, 2.2, 2.05, 1.9, 1.5, 2.2, 2.25, 2.6, 2.5][i]}s`,
                              animationDelay: `${[0.2, 0.5, 0.1, 0, 0, 1.5, 0.2, 0.2, 0.1, 0.2][i]}s`
                            }}></div>
                          ))}
                        </div>
                        
                        <div className="inner" style={{
                          zIndex: 2,
                          gap: '6px',
                          position: 'relative',
                          width: '100%',
                          color: 'white',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '18px',
                          fontWeight: 500,
                          lineHeight: 1.5,
                          transition: 'color 0.2s ease-in-out',
                          whiteSpace: 'nowrap'
                        }}>
                          Reserve Your Place
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
                
                  <div className="flex justify-center mt-8">
                    <button
                      onClick={() => setModalStep(3)}
                      style={{
                        backgroundColor: '#ffffff00',
                        color: '#374151',
                        width: '8.5em',
                        height: '2.9em',
                        border: '#d1d5db 0.2em solid',
                        borderRadius: '11px',
                        textAlign: 'center',
                        transition: 'all 0.6s ease',
                        cursor: 'pointer',
                        fontSize: '1.125rem',
                        fontWeight: '600'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#d1d5db';
                        e.currentTarget.style.color = '#374151';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#ffffff00';
                        e.currentTarget.style.color = '#374151';
                      }}
                    >
                      <span style={{ margin: '0 1.5em' }}>Back</span>
                    </button>
                  </div>
            </div>
            )}
          </div>
        </div>
      )}

      {/* Parcel styling (from classes you added in the SVG) */}
      <style jsx global>{`
        .parcel { stroke-width: 1.2; vector-effect: non-scaling-stroke; }
        .parcel:hover { fill-opacity: 0.9; }
        
        /* Remove all margins/padding from SVG */
        svg {
          margin: 0 !important;
          padding: 0 !important;
          display: block;
          width: 100% !important;
          height: 100% !important;
          max-width: none !important;
          max-height: none !important;
          object-fit: fill;
          vertical-align: top;
        }
        
        /* Specific targeting for the SVG ID */
        #svg2 { 
          margin: 0 !important;
          padding: 0 !important;
          width: 100% !important; 
          height: 100% !important; 
          display: block; 
          max-width: none !important;
          max-height: none !important;
          object-fit: fill;
          vertical-align: top;
        }

        /* Reserve button styles */
        .button::before {
          content: "";
          position: absolute;
          inset: 1px;
          transition: all 0.5s ease-in-out;
          border-radius: calc(0.75rem - 1px);
          z-index: 0;
          background: linear-gradient(
            177.95deg,
            rgba(255, 255, 255, 0.19) 0%,
            rgba(255, 255, 255, 0) 100%
          );
        }
        
        .button::after {
          content: "";
          position: absolute;
          inset: 2px;
          transition: all 0.5s ease-in-out;
          border-radius: calc(0.75rem - 2px);
          z-index: 0;
          background: radial-gradient(
              65.28% 65.28% at 50% 100%,
              rgba(223, 113, 255, 0.8) 0%,
              rgba(223, 113, 255, 0) 100%
            ),
            linear-gradient(0deg, #7a5af8, #7a5af8);
        }
        
        .button:active {
          transform: scale(0.95);
        }
        
        .button:hover .fold {
          margin-top: -1rem;
          margin-right: -1rem;
        }
        
        @keyframes floating-points {
          0% {
            transform: translateY(0);
          }
          85% {
            opacity: 0;
          }
          100% {
            transform: translateY(-55px);
            opacity: 0;
          }
        }
      `}</style>
        </div>
      </>
    );
}
