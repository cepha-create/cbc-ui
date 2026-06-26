import { Box, IconButton, Dialog } from '@chakra-ui/react';
import { LuX, LuPlus, LuMinus, LuRotateCw } from 'react-icons/lu';
import { useState, useRef, useCallback, useEffect } from 'react';

interface Props {
  src:     string;
  isOpen:  boolean;
  onClose: () => void;
}

// Full-screen image viewer with zoom (buttons on desktop, pinch on mobile),
// pan (drag), and rotate. Matches the app's existing dialog/theme tokens.
export function ImageLightbox({ src, isOpen, onClose }: Props) {
  const [scale,    setScale]    = useState(1);
  const [rotation, setRotation] = useState(0);
  const [pan,      setPan]      = useState({ x: 0, y: 0 });

  const containerRef = useRef<HTMLDivElement>(null);

  // Pan (drag) state
  const dragState = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);

  // Pinch-zoom state (mobile)
  const pinchState = useRef<{ startDist: number; startScale: number } | null>(null);

  // Reset everything whenever the dialog opens with a new image
  useEffect(() => {
    if (isOpen) {
      setScale(1);
      setRotation(0);
      setPan({ x: 0, y: 0 });
    }
  }, [isOpen, src]);

  const clampScale = (s: number) => Math.min(4, Math.max(1, s));

  const zoomIn  = () => setScale(s => clampScale(s + 0.5));
  const zoomOut = () => setScale(s => {
    const next = clampScale(s - 0.5);
    if (next === 1) setPan({ x: 0, y: 0 }); // reset pan once fully zoomed out
    return next;
  });
  const rotate  = () => setRotation(r => (r + 90) % 360);

  // ── Global Gesture Interception ───────────────────────────────────────────
  // Binds trackpad pinches, mouse drags, and touch gestures to the window object.
  // Using `{ passive: false }` stops native browser viewport zooming completely,
  // ensuring control bars and close buttons stay locked inside the screen layout.
  useEffect(() => {
    if (!isOpen) return;

    // Handle desktop trackpad / mousewheel pinch-to-zoom safely
    const handleGlobalWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        setScale(s => Math.min(4, Math.max(1, s - e.deltaY * 0.01)));
      }
    };

    // Smooth desktop mouse movement handling (even if cursor leaves the box)
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!dragState.current) return;
      const dx = e.clientX - dragState.current.startX;
      const dy = e.clientY - dragState.current.startY;
      setPan({ x: dragState.current.panX + dx, y: dragState.current.panY + dy });
    };

    const handleGlobalMouseUp = () => {
      dragState.current = null;
    };

    // Mobile pinch-to-zoom + fluent fluid single-finger touch dragging
    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault(); // Terminate native mobile browser scale-to-zoom
        if (pinchState.current) {
          const [a, b] = [e.touches[0], e.touches[1]];
          const newDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          const ratio   = newDist / pinchState.current.startDist;
          setScale(Math.min(4, Math.max(1, pinchState.current.startScale * ratio)));
        }
      } else if (e.touches.length === 1 && dragState.current) {
        e.preventDefault(); // Prevent accidental background scrolling or layout bounce
        const t  = e.touches[0];
        const dx = t.clientX - dragState.current.startX;
        const dy = t.clientY - dragState.current.startY;
        setPan({ x: dragState.current.panX + dx, y: dragState.current.panY + dy });
      }
    };

    const handleGlobalTouchEnd = () => {
      pinchState.current = null;
      dragState.current  = null;
    };

    window.addEventListener('wheel', handleGlobalWheel, { passive: false });
    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('touchmove', handleGlobalTouchMove, { passive: false });
    window.addEventListener('touchend', handleGlobalTouchEnd);
    window.addEventListener('touchcancel', handleGlobalTouchEnd);

    return () => {
      window.removeEventListener('wheel', handleGlobalWheel);
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('touchmove', handleGlobalTouchMove);
      window.removeEventListener('touchend', handleGlobalTouchEnd);
      window.removeEventListener('touchcancel', handleGlobalTouchEnd);
    };
  }, [isOpen]);

  // ── Initial Pointer Down Captures ──────────────────────────────────────────
  const handleMouseDown = (e: React.MouseEvent) => {
    dragState.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
  };

  const getDistance = (touches: React.TouchList) => {
    const [a, b] = [touches[0], touches[1]];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchState.current = { startDist: getDistance(e.touches), startScale: scale };
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      dragState.current = { startX: t.clientX, startY: t.clientY, panX: pan.x, panY: pan.y };
    }
  };

  // Double-click / double-tap to toggle zoom
  const lastTapRef = useRef(0);
  const handleDoubleTap = useCallback(() => {
    if (scale > 1) {
      setScale(1);
      setPan({ x: 0, y: 0 });
    } else {
      setScale(2);
    }
  }, [scale]);

  // Completely eliminate potential scrollbars
  const hiddenScrollbarStyles = {
    '&::-webkit-scrollbar': { display: 'none' },
    scrollbarWidth: 'none' as const,
    msOverflowStyle: 'none' as const,
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={e => { if (!e.open) onClose(); }}>
      <Dialog.Backdrop bg='blackAlpha.800' />
      <Dialog.Positioner overflow='hidden' css={hiddenScrollbarStyles}>
        <Dialog.Content
          maxW='100vw'
          maxH='100vh'
          w='100vw'
          h='100vh'
          bg='transparent'
          boxShadow='none'
          borderRadius='0'
          display='flex'
          alignItems='center'
          justifyContent='center'
          overflow='hidden'
          css={hiddenScrollbarStyles}
        >
          {/* Close button */}
          <IconButton
            aria-label='Close'
            position='fixed'
            top='4'
            right='4'
            zIndex='10'
            variant='ghost'
            color='white'
            _hover={{ bg: 'whiteAlpha.300' }}
            onClick={onClose}
          >
            <LuX size={20} />
          </IconButton>

          {/* Image container */}
          <Box
            ref={containerRef}
            w='full'
            h='full'
            display='flex'
            alignItems='center'
            justifyContent='center'
            overflow='hidden'
            cursor='grab'
            _active={{ cursor: 'grabbing' }}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onDoubleClick={handleDoubleTap}
            onTouchEndCapture={() => {
              const now = Date.now();
              if (now - lastTapRef.current < 300) handleDoubleTap();
              lastTapRef.current = now;
            }}
          >
            <img
              src={src}
              alt='Expanded view'
              draggable={false}
              style={{
                maxWidth: '90%',
                maxHeight: '90%',
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale}) rotate(${rotation}deg)`,
                transition: dragState.current || pinchState.current ? 'none' : 'transform 0.2s ease-out',
                userSelect: 'none',
              }}
            />
          </Box>

          {/* Controls bar — bottom center */}
          <Box
            position='fixed'
            bottom='6'
            left='50%'
            transform='translateX(-50%)'
            display='flex'
            gap='2'
            bg='blackAlpha.700'
            borderRadius='full'
            px='3'
            py='2'
            zIndex='10'
          >
            <IconButton
              aria-label='Zoom out'
              size='sm'
              variant='ghost'
              color='white'
              _hover={{ bg: 'whiteAlpha.300' }}
              onClick={zoomOut}
              disabled={scale <= 1}
            >
              <LuMinus size={16} />
            </IconButton>
            <IconButton
              aria-label='Zoom in'
              size='sm'
              variant='ghost'
              color='white'
              _hover={{ bg: 'whiteAlpha.300' }}
              onClick={zoomIn}
              disabled={scale >= 4}
            >
              <LuPlus size={16} />
            </IconButton>
            <IconButton
              aria-label='Rotate'
              size='sm'
              variant='ghost'
              color='white'
              _hover={{ bg: 'whiteAlpha.300' }}
              onClick={rotate}
            >
              <LuRotateCw size={16} />
            </IconButton>
          </Box>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}